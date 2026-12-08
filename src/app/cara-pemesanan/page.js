"use client";
import React, { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { apiGet } from "@/components/client";

export default function CaraPemesananPage() {
  const [s, setS] = useState({});
  useEffect(() => { apiGet("/api/public/settings").then((r) => setS(r.settings)).catch(() => {}); }, []);
  const steps = [
    ["Registrasi & Login", "Buat akun dengan nama lengkap, email, dan nomor WhatsApp Anda."],
    ["Pilih Paket", "Tentukan paket Basic, Professional, Premium, atau Custom sesuai kebutuhan acara."],
    ["Isi Informasi Acara", "Nama acara, jenis acara, tanggal penggunaan, jam mulai, durasi, dan estimasi peserta. Sistem menampilkan slot yang tersedia pada kalender."],
    ["Pilih Layanan Tambahan", "Bantuan operator Zoom, pembuatan virtual background, desain custom, atau bantuan teknis."],
    ["Review & Konfirmasi", "Rincian biaya dihitung otomatis: harga paket + tambahan durasi + layanan tambahan − diskon."],
    ["Pembayaran", "Transfer ke rekening yang ditampilkan atau scan QRIS, lalu unggah bukti transfer."],
    ["Verifikasi & Persetujuan", "Operator memverifikasi pembayaran dan menyetujui pesanan Anda."],
    ["Terima Link Zoom", "Meeting ID, Passcode, dan link Zoom tersedia di halaman pesanan. Operator siap membantu sesuai paket."],
  ];
  return (
    <PageShell title="Cara Pemesanan" subtitle="Delapan langkah sederhana dari registrasi hingga meeting berlangsung.">
      <ol className="space-y-4">
        {steps.map(([t, d], i) => (
          <li key={i} className="flex gap-4 rounded-2xl bg-white border border-slate-200 p-5 shadow-card">
            <span className="w-9 h-9 rounded-xl bg-brand-600 text-white font-extrabold flex items-center justify-center shrink-0">{i + 1}</span>
            <div><p className="font-bold text-slate-800">{t}</p><p className="text-sm text-slate-500 mt-1">{d}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-8 rounded-2xl bg-amber-50 border border-amber-200 p-5 text-sm text-amber-800">
        <p className="font-bold">Batas waktu pembayaran</p>
        <p className="mt-1">Pesanan dengan status "Menunggu Pembayaran" memiliki batas waktu reservasi. Jika melewati batas, jadwal otomatis dilepaskan kembali agar dapat dipesan orang lain. {s.paymentInstructions ? "" : ""}</p>
      </div>
      {s.cancellationPolicy && (
        <div className="mt-4 rounded-2xl bg-slate-100 border border-slate-200 p-5 text-sm text-slate-600">
          <p className="font-bold text-slate-700">Kebijakan Pembatalan</p>
          <p className="mt-1">{s.cancellationPolicy}</p>
        </div>
      )}
    </PageShell>
  );
}
