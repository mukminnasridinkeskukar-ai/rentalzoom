"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Textarea, LoadingPage, EmptyState, useToast } from "@/components/ui";
import { formatRupiah, formatDateTime, formatDate, minutesToHHmm } from "@/lib/constants";

export default function VerifikasiPembayaran() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () => apiGet("/api/payments?status=PENDING_VERIFICATION").then((r) => setData(r.payments)).catch(() => setData([]));
  useEffect(() => { load(); }, []);
  if (data === null) return <LoadingPage />;

  const verify = async (approve) => {
    setBusy(true);
    try {
      const r = await apiPatch("/api/bookings/" + sel.bookingId, { action: "verify_payment", approve, note });
      toast.success(r.message);
      setSel(null); setNote("");
      load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Periksa bukti transfer sebelum menyetujui pembayaran konsumen">Antrian Verifikasi Pembayaran ({data.length})</CardTitle>
        {data.length === 0 ? <EmptyState title="Tidak ada pembayaran menunggu verifikasi" icon="money" /> : (
          <div className="grid md:grid-cols-2 gap-4">
            {data.map((p) => (
              <button key={p.id} onClick={() => { setSel(p); setNote(""); }} className="text-left rounded-2xl border border-slate-200 bg-white p-4 shadow-card hover:border-brand-300 transition">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">{p.paymentNumber}</span>
                  <Badge color="amber">Menunggu Verifikasi</Badge>
                </div>
                <p className="font-bold text-slate-800 mt-1.5">{p.booking?.eventName}</p>
                <p className="text-xs text-slate-400 font-mono">{p.booking?.bookingNumber} • {p.booking?.user?.name}</p>
                <p className="text-lg font-extrabold text-brand-700 mt-1.5">{formatRupiah(p.amount)}</p>
                <p className="text-[11px] text-slate-400">Dibayar: {formatDateTime(p.paidAt || p.createdAt)}</p>
                {p.proofUrl && <img src={p.proofUrl} alt="Bukti" className="mt-2 max-h-32 rounded-lg border border-slate-200 object-cover w-full" />}
              </button>
            ))}
          </div>
        )}
      </Card>

      <Modal open={!!sel} onClose={() => setSel(null)} title="Verifikasi Pembayaran" size="lg">
        {sel && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-1">
                <p className="font-bold text-slate-800">{sel.booking?.eventName}</p>
                <p className="text-xs text-slate-500 font-mono">{sel.booking?.bookingNumber}</p>
                <p className="text-sm font-bold text-brand-700">{formatRupiah(sel.amount)}</p>
                <p className="text-xs text-slate-500">Metode: {sel.method === "BANK_TRANSFER" ? "Transfer Bank" : sel.method}</p>
                {sel.reference && <p className="text-xs text-slate-500">Referensi: {sel.reference}</p>}
                {sel.booking?.schedule?.[0] && <p className="text-xs text-slate-500">Jadwal: {formatDate(sel.booking.schedule[0].date)} • {minutesToHHmm(sel.booking.schedule[0].startMinutes)} WIB</p>}
              </div>
              {sel.proofUrl && <img src={sel.proofUrl} alt="Bukti transfer" className="rounded-xl border border-slate-200 object-contain max-h-72 w-full bg-white" />}
            </div>
            <Textarea label="Catatan (wajib saat menolak)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="danger" loading={busy} onClick={() => verify(false)}>Tolak</Button>
              <Button variant="success" loading={busy} onClick={() => verify(true)}>Setujui Pembayaran</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
