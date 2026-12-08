"use client";
import React from "react";
import { PageShell } from "@/components/PageShell";

export default function TentangPage() {
  return (
    <PageShell title="Tentang Kami" subtitle="Zoom Rental Platform — solusi penyewaan Zoom Meeting profesional.">
      <div className="max-w-3xl space-y-6 text-sm text-slate-600 leading-relaxed">
        <p>
          Zoom Rental Platform adalah layanan penyewaan Zoom Meeting berbasis web yang dirancang untuk
          menyelenggarakan seminar, webinar, rapat resmi, kelas online, dan berbagai acara lainnya tanpa
          perlu memiliki lisensi Zoom sendiri.
        </p>
        <p>
          Seluruh meeting dikelola dari satu akun Zoom utama oleh tim superadmin dan operator kami.
          Setiap pemesanan memiliki identitas meeting tersendiri, dengan pemeriksaan jadwal otomatis,
          pencegahan bentrok waktu (double booking), serta jeda antarmeeting yang dapat dikonfigurasi
          untuk menjamin kualitas koneksi dan kesiapan tim.
        </p>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            ["Terpusat", "Semua pemesanan dikelola melalui satu dashboard terpusat dengan verifikasi operator."],
            ["Transparan", "Rincian biaya dihitung otomatis dan tersimpan sebagai snapshot saat pesanan dikonfirmasi."],
            ["Aman", "Password terenkripsi, hak akses berbasis role, dan audit log seluruh aktivitas penting."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-card">
              <p className="font-bold text-slate-800">{t}</p>
              <p className="text-xs text-slate-500 mt-1.5">{d}</p>
            </div>
          ))}
        </div>
        <p>
          Kami melayani organisasi, sekolah, kampus, perusahaan, komunitas, dan penyelenggara acara
          dengan dukungan operator berpengalaman serta layanan pembuatan virtual background custom
          sesuai branding Anda.
        </p>
      </div>
    </PageShell>
  );
}
