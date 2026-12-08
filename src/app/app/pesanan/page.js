"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/components/client";
import { Card, CardTitle, Badge, LoadingPage, EmptyState, Tabs, Input, Button } from "@/components/ui";
import { BOOKING_STATUS, formatRupiah, formatDate, minutesToHHmm } from "@/lib/constants";

export default function PesananSaya() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const load = () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    apiGet("/api/bookings?" + params.toString()).then((r) => setData(r.bookings)).catch(() => setData([]));
  };
  useEffect(() => { load(); }, [q, status]);

  if (data === null) return <LoadingPage />;
  const tabs = [
    { value: "", label: "Semua" },
    { value: "PENDING_PAYMENT", label: "Menunggu Pembayaran" },
    { value: "PENDING_APPROVAL", label: "Menunggu Persetujuan" },
    { value: "APPROVED", label: "Disetujui" },
    { value: "ONGOING", label: "Berlangsung" },
    { value: "COMPLETED", label: "Selesai" },
    { value: "CANCELLED", label: "Dibatalkan" },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Cari berdasarkan nomor booking atau nama acara">Pesanan Saya</CardTitle>
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[220px]"><Input placeholder="Cari nomor booking / nama acara..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        <div className="mt-3"><Tabs tabs={tabs} active={status} onChange={setStatus} /></div>
      </Card>

      {data.length === 0 ? (
        <Card><EmptyState title="Tidak ada pesanan" description="Ubah filter atau buat pemesanan baru." icon="calendar"
          action={<Link href="/app/pesan"><Button size="sm">Buat Pemesanan</Button></Link>} /></Card>
      ) : (
        <div className="space-y-3">
          {data.map((b) => {
            const sch = (b.schedule.find((x) => x.status !== "CANCELLED") || b.schedule[0]);
            const m = BOOKING_STATUS[b.status] || {};
            return (
              <Link key={b.id} href={`/app/pesanan/${b.id}`} className="block">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 hover:shadow-pop transition flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-800">{b.eventName}</p>
                      <Badge color={m.color}>{m.label}</Badge>
                      {b.rescheduleStatus === "PENDING" && <Badge color="amber">Perubahan jadwal menunggu</Badge>}
                    </div>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{b.bookingNumber} • Paket {b.packageName}</p>
                    <p className="text-sm text-slate-600 mt-1.5">
                      {sch ? formatDate(sch.date) + " • " + minutesToHHmm(sch.startMinutes) + " - " + minutesToHHmm(sch.endMinutes) + " WIB" : "Jadwal tidak tersedia"}
                    </p>
                  </div>
                  {b.status === "PENDING_PAYMENT" && b.reservationExpiry && (
                    <div className="text-[11px] text-red-500 font-semibold bg-red-50 rounded-lg px-3 py-1.5">
                      Batas bayar: {new Date(b.reservationExpiry).toLocaleString("id-ID")}
                    </div>
                  )}
                  <div className="text-right">
                    <p className="font-extrabold text-brand-700">{formatRupiah(b.total)}</p>
                    <p className="text-[11px] text-slate-400">{b.participants} peserta</p>
                  </div>
                  <svg className="w-4 h-4 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
