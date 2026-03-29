"use client";

import { useEffect,useMemo, useState } from  "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

type Ticket  = {

  id: number;
  title: string;
  priority: string;
  status: string;
  userName: string;
  createdAt: string;
};

type Detail = Ticket & {

  description: string;
  notes: {
    message: string;
    createdAt: string;
  }[];
};

type User = {

  id: number;
  name: string;
  role: "Admin" | "User";
};

const priorityClassMap: Record<string, string> = {

  Low: "bg-green-100 text-green-700",
  Medium: "bg-yellow-100 text-yellow-700",
  High: "bg-red-100 text-red-700",
};

const statusClassMap: Record<string, string> = {

  Open: "bg-blue-100 text-blue-700",
  InProgress: "bg-orange-100 text-orange-700" ,
  Resolved: "bg-gray-100 text-gray-500",
};

const priorityLabelMap: Record<string, string> = {

  Low:"Düşük",
  Medium: "Orta",
  High:"Yüksek",
};

const statusLabelMap: Record<string, string> ={
  Open:"Açık",
  InProgress:"İşlemde",
  Resolved: "Çözüldü",
};

const MAX_TITLE_LENGTH=30;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);

  if (!response.ok) {

    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json();
}

export default function Sayfa() {

  const [ticketlar, setTicketlar] = useState<Ticket[]>([]);
  const [kullanicilar, setKullanicilar] = useState<User[]>([]);
  const [aktifRol, setAktifRol] = useState<"Admin" | "User">("User");
  const [detay, setDetay] = useState<Detail | null>(null);
  const [yeniModal, setYeniModal] = useState(false);
  const [arama, setArama] = useState("");
  const [not, setNot] = useState("");
  const [baslik, setBaslik] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [oncelik, setOncelik] = useState("Medium");

  const benKim = useMemo(
    () => kullanicilar.find((u) => u.role ===aktifRol) ?? null,
    [aktifRol, kullanicilar]
  );

  const gosterilenTicketlar = useMemo(
    () =>
      ticketlar.filter((ticket) =>
        ticket.title.toLowerCase().includes(arama.toLowerCase())
      ),
    [arama, ticketlar]
  );

  const toplamTicket = ticketlar.length;
  const acikSayi = ticketlar.filter((ticket) => ticket.status === "Open" ).length;
  const islemdeSayi = ticketlar.filter((ticket) => ticket.status ==="InProgress" ).length;
  const cozulduSayi = ticketlar.filter((ticket) => ticket.status === "Resolved" ).length;

  useEffect(() => {
    void veriYukle();
  }, []);

  async function veriYukle() {
    try {
      const [ticketVerisi, userVerisi] = await Promise.all([
        fetchJson<Ticket[]>(`${API_URL}/tickets`),
        fetchJson<User[]>(`${API_URL}/users`),
      ]);

      setTicketlar(ticketVerisi);
      setKullanicilar(userVerisi);
    } catch (error) {
      console.error("Veri yüklenemedi:", error);
    }
  }

  async function detayAc(id: number) {
    try {
      const veri = await fetchJson<Detail>(`${API_URL}/tickets/${id}`);
      setDetay(veri);
      setNot("");
    } catch (error) {
      console.error("Detay alınamadı:", error);
    }
  }

  async function durumGuncelle(id: number, durum: string) {
    const response = await fetch(`${API_URL}/tickets/${id}/status`, {
      method: "PUT",
      headers: {
        "Content-Type"  : "application/json",
      },
      body: JSON.stringify({ status: durum }),
    });

    if ( !response.ok ) return;

    setTicketlar((onceki) =>
      onceki.map((ticket) => (ticket.id === id ? { ...ticket, status: durum } : ticket))
    );

    if (detay?.id === id) {

      setDetay((onceki) => (onceki ? { ...onceki, status: durum } : null));
    }
  }

  async function notEkle() {
    if (!not.trim() || !detay) return;

    const response = await fetch(`${API_URL}/tickets/${detay.id}/notes`, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message: not }),
    });

    if (!response.ok) return;

    setNot("");
    await detayAc(detay.id);
  }

  async function ticketOlustur() {
    if (!baslik.trim() || !benKim) return;

    const response = await fetch(`${API_URL}/tickets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: baslik,
        description: aciklama,
        priority: oncelik,
        userId: benKim.id,
      }),
    });

    if (!response.ok) return;

    setBaslik("");
    setAciklama("");
    setOncelik("Medium");
    setYeniModal(false);
    await veriYukle();
  }

  async function ticketSil(id: number) {
    if (!confirm("Bu ticket silinecek. Emin misin?")) return;

    const response = await fetch(`${API_URL}/tickets/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) return;

    setTicketlar((onceki) => onceki.filter((ticket) => ticket.id !== id));

    if (detay?.id === id) {
      setDetay(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">

      <nav className="flex items-center justify-between border-b bg-white px-6 py-3">
        <span className="text-lg font-bold text-blue-600"> 🎫 TicketApp</span>

        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {["Admin", "User"].map((rol) => (
            <button
              key={rol}
              onClick={() => setAktifRol(rol as "Admin" |  "User" )}
              className={`rounded-md px-4 py-1 text-sm font-medium transition ${
                aktifRol === rol
                  ? "bg-white text-blue-600 shadow"
                  : "text-gray-500"
              }`}
            >
              {rol}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {benKim && <span className="text-sm text-gray-600"> 👤 {benKim.name}</span>}

          {aktifRol === "User" && (
            <button
              onClick={() => setYeniModal(true)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              + Ticket Oluştur
            </button>
          )}
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-8 grid grid-cols-4 gap-4">
          {[
            { label: "Toplam", sayi: toplamTicket, renk: "text-blue-600", bg: "bg-blue-50" },
            { label: "Açık", sayi: acikSayi, renk: "text-orange-500", bg: "bg-orange-50" },
            { label: "İşlemde", sayi: islemdeSayi, renk: "text-yellow-600", bg: "bg-yellow-50" },
            { label: "Çözüldü", sayi: cozulduSayi, renk: "text-green-600", bg: "bg-green-50" },
          ].map((kart) => (
            <div key={kart.label} className={`${kart.bg} rounded-xl p-4 text-center`}>
              <p className={`text-2xl font-bold ${kart.renk}`}>{kart.sayi}</p>
              <p className="mt-0.5 text-sm text-gray-500">{kart.label}</p>
            </div>
          ))}
        </div>

        <div className="mb-4">
          <input
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="🔍 Ticket ara..."
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-gray-50 text-gray-500">
              <tr>
                {["#", "Başlık", "Öncelik", "Durum", "Kişi", "Tarih", "İşlemler"].map(
                  (baslik, index) => (
                    <th key={index} className="px-4 py-3 text-left font-medium">
                      {baslik}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody className="divide-y">
              {gosterilenTicketlar.map((ticket) => (
                <tr key={ticket.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-400">{ticket.id}</td>

                  <td className="max-w-[200px] truncate px-4 py-3 font-medium text-gray-800">
                    {ticket.title}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        priorityClassMap[ticket.priority]
                      }`}
                    >
                      {priorityLabelMap[ticket.priority]}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        statusClassMap[ticket.status]
                      }`}
                    >
                      {statusLabelMap[ticket.status]}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-gray-500">{ticket.userName}</td>

                  <td className="px-4 py-3 text-gray-400">
                    {new Date(ticket.createdAt).toLocaleDateString("tr-TR")}
                  </td>

                  <td className="flex items-center gap-2 px-4 py-3">
                    <button
                      onClick={() => detayAc(ticket.id)}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Detay
                    </button>

                    {aktifRol === "Admin" && ticket.status !== "Resolved" && (
                      <button
                        onClick={() =>
                          durumGuncelle(
                            ticket.id,
                            ticket.status === "Open" ? "InProgress" : "Resolved"
                          )
                        }
                        className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600 hover:bg-gray-200"
                      >
                        {ticket.status ==="Open" ? "İşleme Al" : "Çöz"  }
                      </button>
                    )}

                    {aktifRol === "Admin" && (
                      <button
                        onClick={() => ticketSil(ticket.id)}
                        className="rounded bg-red-50 px-2 py-1 text-xs text-red-500 hover:bg-red-100"
                      >
                        Sil
                      </button>
                    )}
                  </td>
                </tr>
              ))}

              {gosterilenTicketlar.length === 0  && ( 
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400">
                    Sonuç bulunamadı.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </main>

      {detay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-start justify-between">
              <h2 className="text-lg font-bold text-gray-800">{detay.title}</h2>
              <button onClick={() => setDetay(null)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>

            <p className="mb-4 text-sm text-gray-500">
              {detay.description || "Açıklama yok."}
            </p>

            <div className="mb-4 flex flex-wrap gap-2">

              <span className={`rounded-full px-2 py-1 text-xs font-medium ${priorityClassMap[detay.priority]}`}>
                {priorityLabelMap[detay.priority]}
              </span>
              <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusClassMap[detay.status]}`}>
                {statusLabelMap[detay.status]}
              </span>
              <span className="text-xs text-gray-400">· {detay.userName}</span>
            </div>

            {aktifRol === "Admin" && (
              <div className="mb-4 flex gap-2">
                {["Open", "InProgress", "Resolved"].map((durum) => (
                  <button
                    key={durum}
                    onClick={() => durumGuncelle(detay.id, durum)}
                    className={`flex-1 rounded-lg border py-2 text-xs font-medium transition ${
                      detay.status === durum
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-gray-200 text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    {statusLabelMap[durum]}
                  </button>
                ))}
              </div>
            )}

            <p className="mb-2 text-xs font-semibold uppercase text-gray-500">Geçmiş</p>

            <div className="mb-4 max-h-36 space-y-1 overflow-y-auto">
              {detay.notes.length === 0 && (
                <p className="text-xs text-gray-400">Henüz not yok.</p>
              )}

              {detay.notes.map((note, index) => (
                <div key={index} className="flex justify-between rounded bg-gray-50 px-3 py-1.5">
                  <span className="text-xs text-gray-700">{note.message}</span>
                  <span className="ml-2 text-xs text-gray-400">
                    {new Date(note.createdAt).toLocaleDateString("tr-TR")}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                value={not}
                onChange={(e) => setNot(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void notEkle()}
                placeholder="Not ekle..."
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={ () => void notEkle() }
                className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
              >
                Ekle
              </button>
            </div>
          </div>
        </div>
      )}

      {yeniModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">Yeni Ticket</h2>
              <button onClick={() => setYeniModal(false)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Başlık{" "}
                  <span className="font-normal text-gray-400">
                    ({baslik.length}/{MAX_TITLE_LENGTH})
                  </span>
                </label>
                <input
                  value={baslik}
                  onChange={(e) => setBaslik(e.target.value.slice(0, MAX_TITLE_LENGTH))}
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Açıklama</label>
                <textarea
                  value={aciklama}
                  onChange={(e) => setAciklama(e.target.value)}
                  rows={3}
                  className="mt-1 w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-700">Öncelik</label>
                <select
                  value={oncelik}
                  onChange={(e) => setOncelik(e.target.value) }
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Low">Düşük</option>
                  <option value="Medium">Orta</option>
                  <option value="High">Yüksek</option>
                </select>
              </div>

              <button
              
                onClick={() => void ticketOlustur()}
                className="w-full rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Oluştur
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
