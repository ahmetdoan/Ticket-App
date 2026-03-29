using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);


builder.Services.AddDbContext<Db>(o => o.UseSqlite("Data Source=tickets.db"));
builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins("http://localhost:3000").AllowAnyHeader().AllowAnyMethod()));


var app =builder.Build();

app.UseCors();


// Tabloları oluştur ve seed data yükle
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<Db>();
    db.Database.EnsureCreated();
    db.Seed();
}



//   kullanıcı endpointleri

app.MapGet("/api/users", (Db db) => {
    var users = db.Users
        .Include(u => u.UserRoles)
        .ThenInclude(ur => ur.Role)
        .Select(u => new {

            u.Id,
            u.Name,
            Role = u.UserRoles.Select(ur => ur.Role.Name).FirstOrDefault() ?? "User"
        }).ToList();
        
    return users ;
});


// tüm ticketları getir
app.MapGet("/api/tickets",(Db db) => 
{
    return db.Tickets
        .Include(t => t.User)
        .OrderByDescending(t => t.CreatedAt)
        .Select(t => new {
            t.Id, t.Title, t.Priority, t.Status,
            UserName = t.User!.Name,
            t.CreatedAt
        })
        .ToList();
});


// Tek ticket getir
app.MapGet("/api/tickets/{id}", (int id, Db db) =>
{
    var t =db.Tickets
        .Include(t => t.User)
        .Include(t => t.Notes)
        .FirstOrDefault(t => t.Id == id);

    if (t == null) return Results.NotFound();


    return Results.Ok(new {
        t.Id, t.Title, t.Description, t.Priority, t.Status,
        UserName =t.User!.Name,
        t.CreatedAt,
        Notes =  t.Notes.OrderBy(n => n.CreatedAt)
    });
});


//   yeni ticket oluştur
app.MapPost("/api/tickets", (CreateReq req, Db db) =>
{
    var ticket = new Ticket {
        Title       = req.Title,
        Description = req.Description,
        Priority    = req.Priority,
        UserId      = req.UserId
    };

    db.Tickets.Add(ticket);
    db.SaveChanges();

    
    return Results.Ok(ticket);
});


//  ticket durumu güncelle
app.MapPut("/api/tickets/{id}/status", (int id, StatusReq req, Db db) =>
{
    var t = db.Tickets.Find(id);
    if (t == null) return Results.NotFound();

    t.Status = req.Status;
    
    db.Notes.Add(new TicketNote { TicketId =id , Message = $"Durum güncellendi → {req.Status} " });
    db.SaveChanges();
    
    return Results.Ok(new { t.Id, t.Title, t.Priority, t.Status, t.CreatedAt });
});


// ticket sil 
app.MapDelete("/api/tickets/{id}", (int id, Db db) => {
    var t = db.Tickets.Find(id);
    if (t == null) return Results.NotFound();

    var notlar = db.Notes.Where(n => n.TicketId ==id ).ToList();
    
    db.Notes.RemoveRange(notlar);
    db.Tickets.Remove(t);
    db.SaveChanges();
    
    return Results.Ok();
});


// Ticketa not ekle
app.MapPost("/api/tickets/{id}/notes", (int id, NoteReq req,Db db) =>
{
    db.Notes.Add(new TicketNote { TicketId = id, Message = req.Message});
    db.SaveChanges();
    
    return Results.Ok();
});

app.Run();