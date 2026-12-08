"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, StatCard, Badge, LoadingPage, EmptyState, Button, useToast } from "@/components/ui";
import { BOOKING_STATUS, formatRupiah, formatDateTime, minutesToHHmm, formatDate } from "@/lib/constants";

export default function ConsumerHome() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [notifs, setNotifs] = useState([]);

  const load = () => {
    apiGet("/api/bookings").then((r) => setData(r.bookings)).catch(() => setData([]));
    apiGet("/api/notifications").then((r) => setNotifs(r.items.slice(0, 6))).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  if (data === null) return <LoadingPage />;

  const active = data.filter((b) => ["APPROVED", "ONGOING"].includes(b.status));
  const pending = data.filter((b) => ["PENDING_PAYMENT", "PENDING_APPROVAL"].includes(b.status));
  const unpaid = data.filter((b) => b.status === "PENDING_PAYMENT");
  const done = data.filter((b) => ["COMPLETED"].includes(b.status));
  const recent = data.slice(0, 5);

  const payNow = (b) => {
    window.location.href = "/app/pesanan/" + b.id;
  };

  return (
    <div className="space-y-6">
      {/* Sambutan */}
      <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-accent-700 text-white p-6 md:p-8">
        <h2 className="text-xl md:text-2xl font-extrabold">Selamat datang kembali!</h2>
        <p className="text-white/80 text-sm mt-1">Butuh Zoom untuk acara berikutnya? Buat pemesanan baru dan sistem kami akan menghitung biayanya secara transparan.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/app/pesan"><Button variant="secondary" className="!bg-white !text-brand-700 hover:!bg-brand-50">+ Buat Pemesanan</Button></Link>
          <Link href="/app/kalender"><Button variant="ghost" className="!text-white !bg-white/10 hover:!bg-white/20">Lihat Kalender</Button></Link>
        </div>
      </div>

      {/* Statistik */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label="Total Pemesanan" value={data.length} icon="bookings" color="blue" />
        <StatCard label="Pemesanan Aktif" value={active.length} icon="video" color="violet" />
        <StatCard label="Menunggu Persetujuan" value={pending.length} icon="clock" color="amber" />
        <StatCard label="Selesai" value={done.length} icon="check" color="green" />
        <StatCard label="Tagihan Belum Dibayar" value={unpaid.length} icon="money" color="red" />
      </div>

      {/* Tagihan belum dibayar */}
      {unpaid.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/60">
          <CardTitle subtitle={`Selesaikan sebelum batas waktu reservasi agar jadwal tidak dilepaskan.`}>Tagihan Belum Dibayar ({unpaid.length})</CardTitle>
          <div className="space-y-2.5">
            {unpaid.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white border border-amber-200 p-3">
                <div className="flex-1 min-w-[180px]">
                  <p className="font-bold text-sm text-slate-800">{b.eventName} <span className="font-mono text-xs text-slate-400">#{b.bookingNumber}</span></p>
                  <p className="text-xs text-slate-500">{b.schedule[0] ? formatDate(b.schedule[0].date) + " • " + minutesToHHmm(b.schedule[0].startMinutes) : "-"}</p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-brand-700 text-sm">{formatRupiah(b.total)}</p>
                  <p className="text-[10px] text-red-500 font-semibold">
                    Batas: {b.reservationExpiry ? formatDateTime(b.reservationExpiry) : "-"}
                  </p>
                </div>
                <Button size="sm" onClick={() => payNow(b)}>Bayar Sekarang</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Notifikasi */}
        <Card>
          <CardTitle action={<Link href="/app/notifikasi" className="text-xs font-semibold text-brand-600 hover:underline">Lihat semua</Link>}>Notifikasi Terbaru</CardTitle>
          {notifs.length === 0 ? <EmptyState title="Belum ada notifikasi" icon="bell" /> : (
            <div className="divide-y divide-slate-100">
              {notifs.map((n) => (
                <div key={n.id} className="py-2.5 flex items-start gap-2.5">
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.isRead ? "bg-brand-500" : "bg-slate-200"}`} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-700">{n.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{formatDateTime(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <button onClick={async () => { await apiPatch("/api/notifications", { id: n.id }); load(); }} className="text-[10px] text-slate-400 hover:text-brand-600 shrink-0">tandai dibaca</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Transaksi terakhir */}
        <Card>
          <CardTitle action={<Link href="/app/pesanan" className="text-xs font-semibold text-brand-600 hover:underline">Lihat semua</Link>}>Riwayat Transaksi Terbaru</CardTitle>
          {recent.length === 0 ? (
            <EmptyState title="Belum ada pemesanan" description="Buat pemesanan pertama Anda sekarang." icon="calendar"
              action={<Link href="/app/pesan"><Button size="sm">Buat Pemesanan</Button></Link>} />
          ) : (
            <div className="divide-y divide-slate-100">
              {recent.map((b) => (
                <Link key={b.id} href={`/app/pesanan/${b.id}`} className="py-2.5 flex items-center gap-3 hover:bg-slate-50 rounded-lg px-1 transition">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{b.eventName}</p>
                    <p className="text-xs text-slate-400 font-mono">{b.bookingNumber} • {formatRupiah(b.total)}</p>
                  </div>
                  <Badge color={BOOKING_STATUS[b.status]?.color}>{BOOKING_STATUS[b.status]?.label}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
