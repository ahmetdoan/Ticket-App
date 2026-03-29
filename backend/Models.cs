using Microsoft.EntityFrameworkCore;


class User
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    
    // Bir kullanıcının birden fazla rolü olabilir (çoktan çoğa)
    public List<UserRole> UserRoles { get; set; } = new();
}

class Role
{
    public int Id { get; set; }
    public string Name { get; set; } = ""; // "Admin" veya "User"
    public List<UserRole> UserRoles { get; set; } = new();
}


// Users ve Roles arasındaki ara tablo (çoktan çoğa ilişki)
class UserRole
{
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public int RoleId { get; set; }
    public Role Role { get; set; } = null!;
}

class Ticket
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    
    public string Priority { get; set; } = "Medium"; // Low / Medium / High
    public string Status { get; set; } = "Open";     // Open / InProgress / Resolved
    
    public int UserId { get; set; }
    public User? User { get; set; }
    
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public List<TicketNote> Notes { get; set; } = new();
}

class TicketNote
{
    public int Id { get; set; }
    public int TicketId { get; set; }
    public string Message { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.Now;
}



class Db : DbContext
{
    public Db(DbContextOptions<Db> o) : base(o) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<TicketNote> Notes => Set<TicketNote>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<UserRole>().HasKey(ur => new { ur.UserId, ur.RoleId });

        // UserRole → User ilişkisi
        mb.Entity<UserRole>()
            .HasOne(ur => ur.User)
            .WithMany(u => u.UserRoles)
            .HasForeignKey(ur => ur.UserId);

        mb.Entity<UserRole>()
            .HasOne(ur => ur.Role)
            .WithMany(r => r.UserRoles)
            .HasForeignKey(ur => ur.RoleId);
    }


    public void Seed()
    {
        if (Users.Any()) return;

        // Roller
        var adminRol = new Role { Name = "Admin" };
        var userRol = new Role { Name = "User" };
        Roles.AddRange(adminRol, userRol);
        SaveChanges();

        // Kullanıcılar
        var admin = new User { Name = "Admin" };
        var ahmet = new User { Name = "Ahmet Doğan" };
        var ayse = new User { Name = "Ayşe Kara" };var mehmet = new User { Name = "Mehmet Yaşar " };
        Users.AddRange(admin, ahmet, ayse, mehmet);
        SaveChanges();

        // Kullanıcı - Rol eşleştirmeleri
        UserRoles.AddRange(
            new UserRole { UserId = admin.Id, RoleId = adminRol.Id },
            new UserRole { UserId = ahmet.Id, RoleId = userRol.Id },
            new UserRole { UserId = mehmet.Id, RoleId = userRol.Id },
            new UserRole { UserId = ayse.Id, RoleId = userRol.Id }
        );
        SaveChanges();

        // Örnek ticketlar
        Tickets.AddRange(
            new Ticket { Title = "Giriş sayfası açılmıyor", Description = "Kullanıcılar sisteme giremiyor.", Priority = "High", Status = "Open", UserId = ahmet.Id, CreatedAt = DateTime.Now.AddDays(-2) },
            new Ticket { Title = "Rapor butonu çalışmıyor", Description = "Butona tıklayınca sayfa donuyor.", Priority = "Medium", Status = "InProgress", UserId = ayse.Id, CreatedAt = DateTime.Now.AddDays(-1) },
            new Ticket { Title = "Kahve makinesi çalışmıyor", Description = "Ofisteki kahve makinası 1 haftadır bozuk.", Priority = "Medium", Status = "InProgress", UserId = mehmet.Id, CreatedAt = DateTime.Now.AddDays(-4) },
            new Ticket { Title = "Şifre maili gelmiyor", Description = "Sıfırlama e-postası ulaşmıyor.", Priority = "Low", Status = "Resolved", UserId = ahmet.Id, CreatedAt = DateTime.Now.AddDays(-5) }
        );
        SaveChanges();
    }
}


record CreateReq(string Title, string Description, string Priority, int UserId);
record StatusReq(string Status);
record NoteReq(string Message);