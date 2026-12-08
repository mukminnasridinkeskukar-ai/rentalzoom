"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Textarea, LoadingPage, EmptyState, Tabs, useToast, Table } from "@/components/ui";
import { PAYMENT_STATUS, formatRupiah, formatDateTime, formatDate, minutesToHHmm } from "@/lib/constants";

export default function ManajemenPembayaran() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [refunds, setRefunds] = useState([]);
  const [tab, setTab] = useState("payments");
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiGet("/api/payments").then((r) => setData(r.payments)).catch(() => setData([]));
    apiGet("/api/admin/refunds").then((r) => setRefunds(r.refunds)).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  if (data === null) return <LoadingPage />;

  const verify = async (approve) => {
    setBusy(true);
    try {
      const r = await apiPatch("/api/bookings/" + sel.bookingId, { action: "verify_payment", approve, note });
      toast.success(r.message);
      setSel(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const processRefund = async (id, status) => {
    try {
      const r = await apiPatch("/api/admin/refunds", { id, status });
      toast.success(r.message);
      load();
    } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle subtitle="Seluruh transaksi pembayaran platform">Manajemen Pembayaran</CardTitle>
        <Tabs tabs={[{ value: "payments", label: "Transaksi" }, { value: "refunds", label: `Refund (${refunds.filter((r) => r.status === "REQUESTED").length})` }]} active={tab} onChange={setTab} />
      </Card>

      {tab === "payments" && (
        <Card>
          {data.length === 0 ? <EmptyState title="Belum ada transaksi" icon="money" /> : (
            <Table head={["No. Pembayaran", "Booking", "Konsumen", "Jumlah", "Metode", "Status", "Verifikator", "Tanggal", "Aksi"]}>
              {data.map((p) => {
                const m = PAYMENT_STATUS[p.status] || {};
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-mono text-xs font-bold text-slate-600">{p.paymentNumber}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-500">{p.booking?.bookingNumber}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{p.booking?.user?.name}</td>
                    <td className="py-2.5 pr-4 font-bold text-brand-700">{formatRupiah(p.amount)}</td>
                    <td className="py-2.5 pr-4 text-slate-500 text-xs">{p.method === "BANK_TRANSFER" ? "Transfer" : p.method}</td>
                    <td className="py-2.5 pr-4"><Badge color={m.color}>{m.label}</Badge></td>
                    <td className="py-2.5 pr-4 text-xs text-slate-400">{p.verifiedBy?.name || "-"}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-400">{formatDateTime(p.createdAt)}</td>
                    <td className="py-2.5 pr-4">
                      {["PENDING_VERIFICATION"].includes(p.status) && <Button size="sm" variant="success" onClick={() => { setSel(p); setNote(""); }}>Verifikasi</Button>}
                      {p.proofUrl && <a href={p.proofUrl} target="_blank" className="text-xs font-bold text-brand-600 hover:underline ml-2">Bukti</a>}
                    </td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}

      {tab === "refunds" && (
        <Card>
          {refunds.length === 0 ? <EmptyState title="Belum ada permintaan refund" icon="money" /> : (
            <Table head={["Booking", "Konsumen", "Jumlah", "Alasan", "Status", "Diproses", "Aksi"]}>
              {refunds.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-600">{r.booking?.bookingNumber}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{r.booking?.user?.name}</td>
                  <td className="py-2.5 pr-4 font-bold text-brand-700">{formatRupiah(r.amount)}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-500 max-w-[220px] truncate">{r.reason || "-"}</td>
                  <td className="py-2.5 pr-4"><Badge color={r.status === "PROCESSED" ? "green" : r.status === "REJECTED" ? "red" : "amber"}>{r.status === "PROCESSED" ? "Diproses" : r.status === "REJECTED" ? "Ditolak" : "Menunggu"}</Badge></td>
                  <td className="py-2.5 pr-4 text-xs text-slate-400">{r.processedBy?.name || "-"}</td>
                  <td className="py-2.5 pr-4">
                    {r.status === "REQUESTED" && (
                      <div className="flex gap-1">
                        <button onClick={() => processRefund(r.id, "PROCESSED")} className="text-[11px] font-bold text-emerald-600 hover:underline">Proses</button>
                        <button onClick={() => processRefund(r.id, "REJECTED")} className="text-[11px] font-bold text-red-600 hover:underline">Tolak</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title="Verifikasi Pembayaran" size="lg">
        {sel && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
                <p className="font-bold text-brand-700 text-lg">{formatRupiah(sel.amount)}</p>
                <p className="text-xs text-slate-500 font-mono">{sel.paymentNumber} • {sel.booking?.bookingNumber}</p>
                <p className="text-xs text-slate-500">{sel.booking?.eventName} — {sel.booking?.user?.name}</p>
                {sel.reference && <p className="text-xs text-slate-500">Ref: {sel.reference}</p>}
              </div>
              {sel.proofUrl && <img src={sel.proofUrl} alt="Bukti" className="rounded-xl border border-slate-200 object-contain max-h-64 w-full bg-white" />}
            </div>
            <Textarea label="Catatan (wajib saat menolak)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="danger" loading={busy} onClick={() => verify(false)}>Tolak</Button>
              <Button variant="success" loading={busy} onClick={() => verify(true)}>Setujui</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
