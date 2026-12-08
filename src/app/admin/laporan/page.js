"use client";
import React, { useEffect, useState } from "react";
import { apiGet, downloadUrl } from "@/components/client";
import { Card, CardTitle, Badge, Button, LoadingPage, EmptyState, Tabs, Input, Table, useToast } from "@/components/ui";
import { formatRupiah, formatDateTime, formatDate } from "@/lib/constants";

export default function LaporanPage() {
  const toast = useToast();
  const [tab, setTab] = useState("bookings");
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    const p = new URLSearchParams({ type: tab, from, to });
    try {
      const r = await apiGet("/api/admin/reports?" + p.toString());
      setData(r);
    } catch (e) { toast.error(e.message); setData({}); }
    setBusy(false);
  };
  useEffect(() => { load(); }, [tab]);
  if (data === null) return <LoadingPage />;

  const exportCsv = async () => {
    const p = new URLSearchParams({ type: tab, from, to, format: "csv" });
    const res = await fetch("/api/admin/reports?" + p.toString());
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    downloadUrl(url, `laporan-${tab}-${from}-sd-${to}.csv`);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast.success("Laporan CSV diunduh (bisa dibuka di Excel)");
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle subtitle="Laporan pemesanan, keuangan, dan kinerja operator dengan ekspor">Laporan & Ekspor Data</CardTitle>
        <Tabs tabs={[{ value: "bookings", label: "Pemesanan" }, { value: "financial", label: "Keuangan" }, { value: "operators", label: "Operator" }]} active={tab} onChange={setTab} />
        <div className="flex flex-wrap items-end gap-3 mt-4">
          <Input label="Dari Tanggal" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <Input label="Sampai Tanggal" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <Button variant="outline" onClick={load} loading={busy}>Terapkan</Button>
          <Button onClick={exportCsv}>Ekspor Excel (CSV)</Button>
          <Button variant="outline" onClick={() => window.print()}>Cetak / PDF</Button>
        </div>
      </Card>

      {tab === "bookings" && data.bookings && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">TOTAL PERIODE</p><p className="text-xl font-extrabold text-slate-800">{data.bookings.length} pesanan</p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">NILAI TOTAL</p><p className="text-xl font-extrabold text-brand-700">{formatRupiah(data.bookings.reduce((a, b) => a + b.total, 0))}</p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">TOTAL DISKON</p><p className="text-xl font-extrabold text-emerald-600">{formatRupiah(data.bookings.reduce((a, b) => a + b.discount, 0))}</p></Card>
          </div>
          <Card>
            <CardTitle>Rincian Pemesanan</CardTitle>
            <Table head={["No. Booking", "Tanggal Pesan", "Konsumen", "Paket", "Acara", "Total", "Status"]}>
              {data.bookings.slice(0, 100).map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-xs font-bold text-slate-600">{b.bookingNumber}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-500">{formatDate(b.createdAt)}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{b.user?.name}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{b.packageName}</td>
                  <td className="py-2.5 pr-4 font-semibold text-slate-700">{b.eventName}</td>
                  <td className="py-2.5 pr-4 font-bold text-brand-700">{formatRupiah(b.total)}</td>
                  <td className="py-2.5 pr-4"><Badge color={{ PENDING_PAYMENT: "amber", PENDING_APPROVAL: "orange", APPROVED: "blue", ONGOING: "violet", COMPLETED: "green", REJECTED: "red", CANCELLED: "gray", EXPIRED: "gray" }[b.status]}>{b.status.replace(/_/g, " ")}</Badge></td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}

      {tab === "financial" && data.summary && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">PENDAPATAN KOTOR</p><p className="text-lg font-extrabold text-brand-700">{formatRupiah(data.summary.grossRevenue)}</p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">DISKON DIBERIKAN</p><p className="text-lg font-extrabold text-emerald-600">{formatRupiah(data.summary.discount)}</p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">REFUND</p><p className="text-lg font-extrabold text-red-500">{formatRupiah(data.summary.refund)}</p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">PENDAPATAN BERSIH</p><p className="text-lg font-extrabold text-slate-800">{formatRupiah(data.summary.netRevenue)}</p></Card>
            <Card className="!p-4"><p className="text-xs text-slate-400 font-semibold">MENUNGGU VERIFIKASI</p><p className="text-lg font-extrabold text-amber-500">{formatRupiah(data.summary.pending)}</p></Card>
          </div>
          <Card>
            <CardTitle subtitle={`${data.summary.successCount} pembayaran berhasil • ${data.summary.pendingCount} menunggu verifikasi`}>Rekap Transaksi</CardTitle>
            <Table head={["No. Pembayaran", "Booking", "Konsumen", "Jumlah", "Metode", "Status", "Tanggal"]}>
              {data.payments.slice(0, 100).map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-xs font-bold text-slate-600">{p.paymentNumber}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">{p.booking?.bookingNumber}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{p.booking?.user?.name}</td>
                  <td className="py-2.5 pr-4 font-bold text-brand-700">{formatRupiah(p.amount)}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-500">{p.method === "BANK_TRANSFER" ? "Transfer" : p.method}</td>
                  <td className="py-2.5 pr-4"><Badge color={{ PENDING: "gray", PENDING_VERIFICATION: "amber", SUCCESS: "green", REJECTED: "red", EXPIRED: "gray", REFUNDED: "violet" }[p.status]}>{p.status.replace(/_/g, " ")}</Badge></td>
                  <td className="py-2.5 pr-4 text-xs text-slate-400">{formatDateTime(p.createdAt)}</td>
                </tr>
              ))}
            </Table>
          </Card>
        </>
      )}

      {tab === "operators" && data.operators && (
        <Card>
          <CardTitle>Kinerja Operator</CardTitle>
          {data.operators.length === 0 ? <EmptyState title="Belum ada operator" icon="users" /> : (
            <Table head={["Operator", "Email", "Status", "Total Tugas", "Selesai", "Meeting Ditangani", "VB Ditangani", "Dibatalkan"]}>
              {data.operators.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-semibold text-slate-700">{o.name}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{o.email}</td>
                  <td className="py-2.5 pr-4"><Badge color={o.isActive ? "green" : "gray"}>{o.isActive ? "Aktif" : "Nonaktif"}</Badge></td>
                  <td className="py-2.5 pr-4 font-bold">{o.totalTasks}</td>
                  <td className="py-2.5 pr-4 font-bold text-emerald-600">{o.doneTasks}</td>
                  <td className="py-2.5 pr-4">{o.meetingsHandled}</td>
                  <td className="py-2.5 pr-4">{o.vbHandled}</td>
                  <td className="py-2.5 pr-4 text-red-500">{o.cancelledTasks}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}
    </div>
  );
}
