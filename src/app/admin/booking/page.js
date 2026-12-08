"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/components/client";
import { Card, CardTitle, Badge, LoadingPage, EmptyState, Tabs, Input, Button, Table } from "@/components/ui";
import { BOOKING_STATUS, formatRupiah, formatDateTime, formatDate, minutesToHHmm } from "@/lib/constants";

export default function AdminBooking() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (status) p.set("status", status);
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    apiGet("/api/bookings?" + p.toString()).then((r) => setData(r.bookings)).catch(() => setData([]));
  }, [q, status, from, to]);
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
    <Card>
      <CardTitle subtitle="Pencarian dan filter seluruh pemesanan di platform">Manajemen Booking ({data.length})</CardTitle>
      <div className="grid sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2"><Input placeholder="Cari nomor booking / acara / konsumen..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Input label="" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <div className="mt-3"><Tabs tabs={tabs} active={status} onChange={setStatus} /></div>
      <div className="mt-4">
        {data.length === 0 ? <EmptyState title="Tidak ada pesanan" icon="list" /> : (
          <Table head={["No. Booking", "Konsumen", "Acara", "Jadwal", "Paket", "Total", "Status", "Invoice", "Detail"]}>
            {data.map((b) => {
              const m = BOOKING_STATUS[b.status] || {};
              return (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-xs font-bold text-slate-600">{b.bookingNumber}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{b.user?.name}<span className="block text-[10px] text-slate-400">{b.user?.email}</span></td>
                  <td className="py-2.5 pr-4 font-semibold text-slate-700">{b.eventName}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-500">{b.schedule[0] ? formatDate(b.schedule[0].date) + " • " + minutesToHHmm(b.schedule[0].startMinutes) : "-"}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{b.packageName}</td>
                  <td className="py-2.5 pr-4 font-bold text-brand-700">{formatRupiah(b.total)}</td>
                  <td className="py-2.5 pr-4"><Badge color={m.color}>{m.label}</Badge></td>
                  <td className="py-2.5 pr-4">{b.invoice ? <a href={`/invoice/${b.invoice.number}`} target="_blank" className="text-xs font-bold text-brand-600 hover:underline">{b.invoice.number}</a> : "-"}</td>
                  <td className="py-2.5 pr-4"><a href={`/operator/pesanan/${b.id}`} className="text-xs font-bold text-brand-600 hover:underline">Buka →</a></td>
                </tr>
              );
            })}
          </Table>
        )}
      </div>
    </Card>
  );
}
