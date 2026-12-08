"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/components/client";
import { Card, CardTitle, Badge, LoadingPage, EmptyState, Tabs, Input, Button } from "@/components/ui";
import { BOOKING_STATUS, formatRupiah, formatDate, minutesToHHmm } from "@/lib/constants";

export default function OperatorPesanan() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    apiGet("/api/bookings?" + params.toString()).then((r) => setData(r.bookings)).catch(() => setData([]));
  }, [q, status]);
  if (data === null) return <LoadingPage />;

  const tabs = [
    { value: "", label: "Semua" },
    { value: "PENDING_PAYMENT", label: "Menunggu Bayar" },
    { value: "PENDING_APPROVAL", label: "Menunggu Persetujuan" },
    { value: "APPROVED", label: "Disetujui" },
    { value: "ONGOING", label: "Berlangsung" },
    { value: "COMPLETED", label: "Selesai" },
    { value: "REJECTED", label: "Ditolak" },
    { value: "CANCELLED", label: "Batal" },
    { value: "EXPIRED", label: "Kedaluwarsa" },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Semua permintaan pemesanan konsumen">Pesanan Masuk</CardTitle>
        <Input placeholder="Cari nomor booking / nama acara / konsumen..." value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="mt-3"><Tabs tabs={tabs} active={status} onChange={setStatus} /></div>
      </Card>
      {data.length === 0 ? <Card><EmptyState title="Tidak ada pesanan" icon="list" /></Card> : (
        <div className="space-y-3">
          {data.map((b) => {
            const m = BOOKING_STATUS[b.status] || {};
            const needVerify = b.payments.some((p) => p.status === "PENDING_VERIFICATION");
            const needMeeting = b.status === "APPROVED" && !b.meeting?.joinUrl;
            return (
              <Link key={b.id} href={`/operator/pesanan/${b.id}`} className="block">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 hover:shadow-pop transition flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[220px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-800">{b.eventName}</p>
                      <Badge color={m.color}>{m.label}</Badge>
                      {needVerify && <Badge color="red">Perlu verifikasi</Badge>}
                      {needMeeting && <Badge color="amber">Setup meeting</Badge>}
                      {b.rescheduleStatus === "PENDING" && <Badge color="violet">Ganti jadwal?</Badge>}
                    </div>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{b.bookingNumber} • {b.user?.name}</p>
                    <p className="text-sm text-slate-600 mt-1">{b.schedule[0] ? formatDate(b.schedule[0].date) + " • " + minutesToHHmm(b.schedule[0].startMinutes) + " WIB" : "-"} • {b.participants} peserta</p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-brand-700">{formatRupiah(b.total)}</p>
                    <p className="text-[11px] text-slate-400">Paket {b.packageName}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
