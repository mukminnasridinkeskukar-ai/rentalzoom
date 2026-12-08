"use client";
import React, { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { apiGet } from "@/components/client";

export default function PrivacyPage() {
  const [s, setS] = useState({ privacy: "" });
  useEffect(() => { apiGet("/api/public/settings").then((r) => setS(r.settings)).catch(() => {}); }, []);
  const sections = [
    ["Data yang Kami Kumpulkan", "Nama lengkap, email, nomor WhatsApp, informasi organisasi, detail acara, serta bukti pembayaran yang Anda unggah."],
    ["Penggunaan Data", "Data digunakan untuk pengelolaan pemesanan, verifikasi pembayaran, penyiapan meeting Zoom, komunikasi operasional, dan laporan keuangan internal."],
    ["Keamanan Data", "Password disimpan dalam bentuk terenkripsi (hash). Akses data dibatasi berdasarkan peran (RBAC): konsumen hanya dapat melihat data miliknya; operator dan superadmin sesuai kebutuhan operasional. Aktivitas penting tercatat dalam audit log."],
    ["Berbagi Data", "Kami tidak menjual atau membagikan data pribadi kepada pihak ketiga, kecuali untuk keperluan penyediaan layanan (mis. payment gateway) atau diwajibkan hukum."],
    ["Bukti Pembayaran", "Bukti transfer hanya dapat diakses oleh pemilik pesanan dan operator berwenang untuk verifikasi."],
    ["Retensi & Penghapusan", "Data transaksi disimpan sesuai kebutuhan operasional dan kewajiban laporan. Anda dapat menghubungi kami untuk permintaan penghapusan akun."],
    ["Kebijakan Privasi", s.privacy || "Kami menjaga keamanan data pribadi Anda dan hanya menggunakannya untuk keperluan operasional layanan."],
  ];
  return (
    <PageShell title="Kebijakan Privasi" subtitle="Bagaimana kami mengumpulkan, menggunakan, dan melindungi data Anda.">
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
