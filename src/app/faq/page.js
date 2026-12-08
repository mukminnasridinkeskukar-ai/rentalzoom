"use client";
import React, { useState } from "react";
import { PageShell } from "@/components/PageShell";

const faqs = [
  ["Bagaimana cara memesan layanan Zoom?", "Buat akun, pilih paket, tentukan tanggal, jam, durasi, dan jumlah peserta, tambahkan layanan opsional (operator/virtual background), lalu lakukan pembayaran. Operator akan memverifikasi dan menyiapkan link Zoom Anda."],
  ["Kapan link Zoom saya aktif?", "Setelah pembayaran terverifikasi dan pesanan disetujui operator, link Zoom, Meeting ID, dan Passcode tersedia di halaman pesanan Anda. Anda akan mendapat notifikasi."],
  ["Apakah ada bantuan operator saat meeting?", "Ya, tersedia pada paket Professional dan Premium, atau sebagai layanan tambahan. Operator membantu pengaturan meeting, peserta bergabung, tampilan meeting, dan kendala teknis."],
  ["Bagaimana jika jadwal saya perlu diubah?", "Ajukan perubahan jadwal dari halaman detail pesanan. Operator akan menyetujui jika slot tersedia. Sistem mencegah double booking secara otomatis."],
  ["Metode pembayaran apa saja yang didukung?", "Transfer bank manual dengan verifikasi operator serta QRIS/Virtual Account melalui payment gateway (sesuai ketersediaan)."],
  ["Apakah data pembayaran saya aman?", "Bukti transfer hanya dapat dilihat oleh Anda dan operator berwenang. Semua aktivitas penting tercatat pada audit log."],
  ["Bisakah aplikasi dipasang di HP?", "Bisa. Aplikasi berbasis PWA — buka di Chrome/Safari lalu pilih 'Install App' / 'Add to Home Screen' tanpa mengunduh APK."],
  ["Bagaimana kebijakan pembatalan dan refund?", "Pembatalan dapat diajukan dari halaman pesanan sebelum meeting berlangsung. Pembayaran yang sudah terverifikasi akan masuk proses refund sesuai kebijakan."],
];

export default function FaqPage() {
  const [open, setOpen] = useState(0);
  return (
    <PageShell title="FAQ" subtitle="Pertanyaan yang sering diajukan tentang layanan sewa Zoom.">
      <div className="space-y-3 max-w-3xl">
        {faqs.map(([q, a], i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <button onClick={() => setOpen(open === i ? -1 : i)} className="w-full flex items-center justify-between px-5 py-4 text-left">
              <span className="font-semibold text-sm text-slate-700">{q}</span>
              <svg className={`w-4 h-4 text-slate-400 transition-transform ${open === i ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            {open === i && <p className="px-5 pb-4 text-sm text-slate-500 leading-relaxed">{a}</p>}
          </div>
        ))}
      </div>
    </PageShell>
  );
}
