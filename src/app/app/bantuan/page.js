"use client";
import React, { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { apiGet } from "@/components/client";

export default function BantuanKonsumen() {
  const [s, setS] = useState({ email: "support@zoomrental.id", whatsapp: "6281234567890", operationalHours: "08:00 - 21:00", operationalDays: "Senin - Sabtu", cancellationPolicy: "" });
  useEffect(() => { apiGet("/api/public/settings").then((r) => setS(r.settings)).catch(() => {}); }, []);
  const wa = String(s.whatsapp || "").replace(/[^0-9]/g, "");
  return (
    <div className="space-y-5 max-w-3xl">
      <Card>
        <h3 className="font-bold text-slate-800">Pusat Bantuan Konsumen</h3>
        <p className="text-sm text-slate-500 mt-1">Temukan jawaban cepat atau hubungi tim kami.</p>
        <div className="grid sm:grid-cols-2 gap-3 mt-4">
          <a href={`https://wa.me/${wa}`} target="_blank" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 hover:shadow transition">
            <p className="font-bold text-emerald-700 text-sm">WhatsApp Support</p>
            <p className="text-xs text-emerald-600 mt-1">{s.whatsapp}</p>
          </a>
          <a href={`mailto:${s.email}`} className="rounded-xl border border-brand-200 bg-brand-50 p-4 hover:shadow transition">
            <p className="font-bold text-brand-700 text-sm">Email</p>
            <p className="text-xs text-brand-600 mt-1">{s.email}</p>
          </a>
        </div>
        <p className="text-xs text-slate-400 mt-3">Jam operasional: {s.operationalDays} • {s.operationalHours} WIB</p>
      </Card>
      <Card>
        <h3 className="font-bold text-slate-800 mb-3">Pertanyaan Cepat</h3>
        <div className="space-y-3 text-sm text-slate-600">
          <div><p className="font-semibold text-slate-700">Link Zoom belum muncul?</p><p className="text-slate-500 mt-1">Link tersedia setelah pembayaran terverifikasi dan operator menyetujui pesanan serta menyiapkan meeting. Cek halaman "Link Zoom".</p></div>
          <div><p className="font-semibold text-slate-700">Ingin mengubah jadwal?</p><p className="text-slate-500 mt-1">Buka detail pesanan → tombol "Ubah Jadwal" → ajukan tanggal baru. Operator akan menyetujui bila slot tersedia.</p></div>
          <div><p className="font-semibold text-slate-700">Pembayaran ditolak?</p><p className="text-slate-500 mt-1">Periksa catatan operator pada kartu pembayaran, lalu unggah ulang bukti transfer yang benar.</p></div>
          <div><p className="font-semibold text-slate-700">Refund?</p><p className="text-slate-500 mt-1">{s.cancellationPolicy || "Pembatalan dengan pembayaran terverifikasi otomatis membuat permintaan refund yang diproses admin."}</p></div>
        </div>
      </Card>
    </div>
  );
}
