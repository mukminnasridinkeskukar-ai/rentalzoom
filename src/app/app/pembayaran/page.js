"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, Badge, LoadingPage, EmptyState, Tabs, useToast } from "@/components/ui";
import { PAYMENT_STATUS, formatRupiah, formatDateTime } from "@/lib/constants";

export default function PembayaranKonsumen() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("");
  const [instructions, setInstructions] = useState("");
  useEffect(() => {
    apiGet("/api/payments?" + (status ? "status=" + status : "")).then((r) => { setData(r.payments); setInstructions(r.paymentInstructions); }).catch(() => setData([]));
  }, [status]);

  if (data === null) return <LoadingPage />;
  const tabs = [
    { value: "", label: "Semua" },
    { value: "PENDING", label: "Belum Dibayar" },
    { value: "PENDING_VERIFICATION", label: "Menunggu Verifikasi" },
    { value: "SUCCESS", label: "Berhasil" },
    { value: "REJECTED", label: "Ditolak" },
    { value: "EXPIRED", label: "Kedaluwarsa" },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Semua tagihan dan status pembayaran pesanan Anda">Pembayaran</CardTitle>
        {instructions && <div className="rounded-xl bg-brand-50 border border-brand-200 p-3.5 text-sm text-brand-900 mb-3"><b>Instruksi:</b> {instructions}</div>}
        <Tabs tabs={tabs} active={status} onChange={setStatus} />
      </Card>
      {data.length === 0 ? (
        <Card><EmptyState title="Tidak ada tagihan" icon="money" /></Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {data.map((p) => {
            const m = PAYMENT_STATUS[p.status] || {};
            const b = p.booking;
            return (
              <Card key={p.id} className="!p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">{p.paymentNumber}</span>
                  <Badge color={m.color}>{m.label}</Badge>
                </div>
                <p className="font-bold text-slate-800 mt-1.5">{b?.eventName}</p>
                <p className="text-xs text-slate-400 font-mono">{b?.bookingNumber}</p>
                <p className="text-lg font-extrabold text-brand-700 mt-2">{formatRupiah(p.amount)}</p>
                <p className="text-xs text-slate-400">Metode: {p.method === "BANK_TRANSFER" ? "Transfer Bank" : p.method} • {formatDateTime(p.createdAt)}</p>
                {p.proofUrl && <a href={p.proofUrl} target="_blank" className="text-xs font-semibold text-brand-600 hover:underline mt-1 inline-block">Lihat bukti transfer</a>}
                {["PENDING", "REJECTED"].includes(p.status) && p.booking && (
                  <Link href={`/app/pesanan/${p.bookingId}`}>
                    <button className="mt-3 w-full rounded-xl bg-brand-600 py-2 text-xs font-bold text-white hover:bg-brand-700">
                      {p.status === "REJECTED" ? "Unggah Ulang Bukti" : "Bayar Sekarang"}
                    </button>
                  </Link>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
