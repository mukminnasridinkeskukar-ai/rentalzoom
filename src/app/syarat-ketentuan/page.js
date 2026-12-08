"use client";
import React, { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { apiGet } from "@/components/client";

export default function TermsPage() {
  const [s, setS] = useState({ terms: "" });
  useEffect(() => { apiGet("/api/public/settings").then((r) => setS(r.settings)).catch(() => {}); }, []);
  const sections = [
    ["1. Layanan", "Zoom Rental Platform menyediakan layanan sewa Zoom Meeting dengan pengelolaan penuh oleh operator. Layanan mencakup penyediaan link meeting, pengaturan jadwal, serta layanan tambahan sesuai paket yang dipilih."],
    ["2. Pemesanan & Pembayaran", "Pemesanan dilakukan melalui dashboard. Setiap pemesanan memiliki batas waktu reservasi pembayaran. Pembayaran diverifikasi oleh operator sebelum pesanan disetujui. Harga yang berlaku adalah harga saat pesanan dikonfirmasi (snapshot)."],
    ["3. Jadwal & Perubahan", "Sistem memeriksa ketersediaan jadwal dan mencegah double booking. Perubahan jadwal diajukan melalui halaman pesanan dan memerlukan persetujuan operator sesuai ketersediaan slot."],
    ["4. Pembatalan & Refund", s.cancellationPolicy || "Pembatalan dapat diajukan sesuai kebijakan pembatalan yang berlaku. Pembayaran terverifikasi dapat dikembalikan melalui proses refund."],
    ["5. Hak & Kewajiban Konsumen", "Konsumen dilarang menggunakan layanan untuk aktivitas melanggar hukum. Konsumen hanya memperoleh hak host bila diizinkan. Password akun utama Zoom dan Host Key tidak akan pernah dibagikan."],
    ["6. Tanggung Jawab", "Kami berupaya menjaga kualitas layanan namun tidak bertanggung jawab atas gangguan yang bersumber dari pihak ketiga (internet, platform Zoom). Bantuan teknis tersedia sesuai paket."],
    ["7. Syarat Umum", s.terms || "Dengan menggunakan layanan ini, Anda menyetujui seluruh ketentuan yang berlaku."],
  ];
  return (
    <PageShell title="Syarat & Ketentuan" subtitle="Ketentuan penggunaan layanan Zoom Rental Platform.">
      <div className="max-w-3xl space-y-5">
        {sections.map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-card">
            <p className="font-bold text-slate-800">{t}</p>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">{d}</p>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
