"use client";
import React, { useEffect, useState } from "react";
import { apiGet } from "@/components/client";
import { formatRupiah } from "@/lib/constants";
import { InstallPwaButton } from "@/components/client";

function Packages() {
  const [pkgs, setPkgs] = useState(null);
  useEffect(() => { apiGet("/api/packages").then((r) => setPkgs(r.packages)).catch(() => setPkgs([])); }, []);
  if (!pkgs) return <div className="py-16 text-center text-slate-400 text-sm">Memuat paket...</div>;
  if (!pkgs.length) return <div className="py-16 text-center text-slate-400 text-sm">Paket segera hadir</div>;
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5">
      {pkgs.map((p) => (
        <div key={p.id} className={`relative rounded-3xl border p-6 flex flex-col bg-white shadow-card transition hover:-translate-y-1 hover:shadow-pop ${p.badge === "Terpopuler" ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"}`}>
          {p.badge && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent-600 text-white text-[11px] font-bold px-3 py-1">{p.badge}</span>}
          <h3 className="text-lg font-extrabold text-slate-800">{p.name}</h3>
          <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{p.description}</p>
          <div className="mt-4">
            <p className="text-2xl font-extrabold text-brand-700">{formatRupiah(p.basePrice)}</p>
            <p className="text-[11px] text-slate-400">/ {p.baseDurationHours} jam pertama • +{formatRupiah(p.extraHourPrice)}/jam berikutnya</p>
            <p className="text-[11px] text-slate-400">Hingga {p.maxParticipants} peserta</p>
          </div>
          <ul className="mt-4 space-y-2 flex-1">
            {(p.features || []).map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                {f}
              </li>
            ))}
          </ul>
          <a href="/daftar" className="mt-6 inline-flex justify-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700 transition">Pilih Paket</a>
        </div>
      ))}
    </div>
  );
}

const faqs = [
  ["Bagaimana cara memesan layanan Zoom?", "Buat akun, pilih paket, tentukan tanggal, jam, durasi, dan jumlah peserta, tambahkan layanan opsional (operator/virtual background), lalu lakukan pembayaran. Operator akan memverifikasi dan menyiapkan link Zoom Anda."],
  ["Kapan link Zoom saya aktif?", "Setelah pembayaran terverifikasi dan pesanan disetujui operator, link Zoom, Meeting ID, dan Passcode tersedia di halaman pesanan Anda."],
  ["Apakah ada bantuan operator saat meeting?", "Ya, tersedia pada paket Professional dan Premium, atau sebagai layanan tambahan pada paket Basic. Operator akan membantu pengaturan meeting, peserta, dan kendala teknis."],
  ["Bagaimana jika jadwal saya bentrok atau perlu diubah?", "Ajukan perubahan jadwal dari halaman pesanan. Operator akan menyetujui jika slot tersedia. Sistem otomatis mencegah pemesanan ganda (double booking)."],
  ["Metode pembayaran apa saja yang didukung?", "Transfer bank manual dengan verifikasi operator, serta QRIS/ Virtual Account melalui payment gateway (sesuai ketersediaan)."],
  ["Bisakah aplikasi dipasang di HP?", "Bisa. Aplikasi ini berbasis PWA — buka di Chrome/Safari lalu pilih 'Install App' atau 'Add to Home Screen' tanpa perlu mengunduh APK."],
];

export default function Landing() {
  const [faqOpen, setFaqOpen] = useState(0);
  return (
    <div className="bg-white">
      {/* NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/icons/icon-192.png" className="w-9 h-9 rounded-xl" alt="Logo" />
            <span className="font-extrabold text-slate-800">Zoom Rental <span className="text-brand-600">Platform</span></span>
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <a href="/paket" className="hover:text-brand-600">Paket</a>
            <a href="/cara-pemesanan" className="hover:text-brand-600">Cara Pemesanan</a>
            <a href="/faq" className="hover:text-brand-600">FAQ</a>
            <a href="/kontak" className="hover:text-brand-600">Kontak</a>
          </nav>
          <div className="flex items-center gap-2">
            <a href="/login" className="hidden sm:inline-flex rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Masuk</a>
            <a href="/daftar" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">Daftar Gratis</a>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-600 to-accent-700" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-accent-400/20 blur-2xl" />
        <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-28 grid lg:grid-cols-2 gap-10 items-center">
          <div className="text-white">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> PLATFORM SEWA ZOOM #1 UNTUK ACARA ANDA
            </span>
            <h1 className="mt-5 text-4xl md:text-5xl font-extrabold leading-tight">
              Sewa Zoom Meeting <span className="text-amber-300">Profesional</span> untuk Seminar, Rapat & Acara Anda
            </h1>
            <p className="mt-4 text-white/80 text-base md:text-lg leading-relaxed max-w-xl">
              Pilih paket, tentukan jadwal, dan dapatkan link Zoom yang dikelola penuh oleh operator berpengalaman.
              Termasuk layanan bantuan operator dan pembuatan virtual background custom.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/daftar" className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-700 shadow-lg hover:bg-brand-50 transition">Mulai Pesan Sekarang</a>
              <a href="/paket" className="rounded-xl border border-white/40 px-6 py-3 text-sm font-bold text-white hover:bg-white/10 transition">Lihat Paket & Harga</a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-white/85 text-sm font-medium">
              <span className="flex items-center gap-2"><svg className="w-4.5 h-4.5 w-5 h-5 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> Anti double booking</span>
              <span className="flex items-center gap-2"><svg className="w-5 h-5 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> Verifikasi cepat</span>
              <span className="flex items-center gap-2"><svg className="w-5 h-5 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg> Operator berpengalaman</span>
            </div>
          </div>
          {/* Mock card */}
          <div className="relative hidden lg:block">
            <div className="bg-white rounded-3xl shadow-2xl p-6 max-w-md mx-auto rotate-2 hover:rotate-0 transition duration-300">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="w-11 h-11 rounded-2xl bg-brand-600 flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                </div>
                <div>
                  <p className="font-bold text-slate-800">Webinar Nasional 2026</p>
                  <p className="text-xs text-slate-400">Sabtu, 14 Februari • 09:00 - 12:00 • 250 peserta</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] text-slate-400 font-semibold">PAKET</p><p className="font-bold text-slate-700">Premium</p></div>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] text-slate-400 font-semibold">STATUS</p><p className="font-bold text-emerald-600">Disetujui</p></div>
                <div className="rounded-xl bg-brand-50 p-3 col-span-2"><p className="text-[10px] text-brand-400 font-semibold">LINK ZOOM AKTIF</p><p className="font-mono text-xs text-brand-700 truncate">zoom.us/j/8421... • Passcode: 7Kd9#</p></div>
              </div>
              <div className="mt-4 flex gap-2">
                <span className="rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold px-3 py-1">Operator siap</span>
                <span className="rounded-full bg-accent-100 text-accent-700 text-[11px] font-bold px-3 py-1">Virtual background selesai</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="max-w-6xl mx-auto px-4 -mt-1 py-14">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["500+", "Meeting berhasil diselenggarakan"],
            ["99,9%", "Jadwal tanpa bentrok (anti double booking)"],
            ["<15 mnt", "Rata-rata verifikasi pembayaran"],
            ["24/7", "Dukungan operator pada hari acara"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-card">
              <p className="text-2xl md:text-3xl font-extrabold text-brand-700">{v}</p>
              <p className="text-xs text-slate-500 mt-1.5">{l}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PAKET */}
      <section id="paket" className="bg-slate-50 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-extrabold tracking-widest text-accent-600">PAKET LAYANAN</span>
            <h2 className="text-3xl font-extrabold text-slate-800 mt-2">Harga Transparan, Tanpa Biaya Tersembunyi</h2>
            <p className="text-slate-500 mt-2 text-sm">Rincian biaya dihitung otomatis sebelum checkout. Semua harga dikonfirmasi ulang oleh sistem.</p>
          </div>
          <Packages />
        </div>
      </section>

      {/* CARA KERJA */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <span className="text-xs font-extrabold tracking-widest text-accent-600">ALUR PEMESANAN</span>
          <h2 className="text-3xl font-extrabold text-slate-800 mt-2">Empat Langkah Mudah</h2>
        </div>
        <div className="grid md:grid-cols-4 gap-5">
          {[
            ["1", "Daftar & Pilih Paket", "Buat akun gratis lalu pilih paket sesuai kebutuhan acara Anda."],
            ["2", "Tentukan Jadwal", "Pilih tanggal, jam, dan durasi pada kalender ketersediaan real-time."],
            ["3", "Bayar & Verifikasi", "Transfer atau scan QRIS, unggah bukti, dan operator memverifikasi."],
            ["4", "Meeting Dimulai", "Terima link Zoom, Meeting ID, dan Passcode di dashboard Anda."],
          ].map(([n, t, d]) => (
            <div key={n} className="relative rounded-2xl bg-white border border-slate-200 p-6 shadow-card">
              <span className="absolute -top-4 left-6 w-9 h-9 rounded-xl bg-accent-600 text-white font-extrabold flex items-center justify-center shadow">{n}</span>
              <h3 className="font-bold text-slate-800 mt-3">{t}</h3>
              <p className="text-sm text-slate-500 mt-2">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FITUR */}
      <section className="bg-white py-16 border-y border-slate-100">
        <div className="max-w-6xl mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="text-xs font-extrabold tracking-widest text-accent-600">KEUNGGULAN PLATFORM</span>
            <h2 className="text-3xl font-extrabold text-slate-800 mt-2">Satu Akun Zoom Utama, Kelola Penuh oleh Tim Kami</h2>
            <p className="text-slate-500 mt-3 text-sm leading-relaxed">
              Seluruh meeting dikelola dari akun Zoom utama oleh superadmin dan operator. Setiap pemesanan
              mendapat identitas meeting sendiri, sistem memeriksa jadwal sebelum persetujuan, dan mencegah
              bentrok waktu secara otomatis dengan jeda antarmeeting yang dapat dikonfigurasi.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mt-6">
              {[
                ["Kalender ketersediaan real-time", "Lihat slot terisi/tersedia sebelum memesan"],
                ["Invoice otomatis", "Rincian biaya jelas dan dapat diunduh"],
                ["Virtual background custom", "Desain sesuai tema acara dan logo organisasi"],
                ["PWA di HP & tablet", "Pasang dari browser tanpa APK"],
              ].map(([t, d]) => (
                <div key={t} className="rounded-xl bg-slate-50 p-4">
                  <p className="font-bold text-sm text-slate-700 flex items-center gap-2">
                    <svg className="w-4 h-4 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" /></svg>{t}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{d}</p>
                </div>
              ))}
            </div>
            <div className="mt-6"><InstallPwaButton className="!bg-brand-600 hover:!bg-brand-700" /></div>
          </div>
          <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-accent-700 p-8 text-white">
            <h3 className="text-xl font-extrabold">Layanan Tambahan</h3>
            <div className="mt-5 space-y-4">
              {[
                ["Bantuan Operator Zoom", "Operator menjadi host/co-host, mengatur peserta dan tampilan meeting."],
                ["Pembuatan Virtual Background", "Desain background profesional sesuai tema dan branding Anda."],
                ["Desain Custom", "Kebutuhan desain khusus untuk acara besar Anda."],
                ["Bantuan Teknis Tambahan", "Prioritas dukungan kendala teknis sebelum & selama meeting."],
              ].map(([t, d]) => (
                <div key={t} className="flex gap-3 rounded-2xl bg-white/10 p-4">
                  <svg className="w-6 h-6 shrink-0 text-amber-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                  <div><p className="font-bold">{t}</p><p className="text-sm text-white/75 mt-0.5">{d}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-4 py-16">
        <div className="text-center mb-8">
          <span className="text-xs font-extrabold tracking-widest text-accent-600">FAQ</span>
          <h2 className="text-3xl font-extrabold text-slate-800 mt-2">Pertanyaan yang Sering Diajukan</h2>
        </div>
        <div className="space-y-3">
          {faqs.map(([q, a], i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <button onClick={() => setFaqOpen(faqOpen === i ? -1 : i)} className="w-full flex items-center justify-between px-5 py-4 text-left">
                <span className="font-semibold text-sm text-slate-700">{q}</span>
                <svg className={`w-4 h-4 text-slate-400 transition-transform ${faqOpen === i ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
              {faqOpen === i && <p className="px-5 pb-4 text-sm text-slate-500 leading-relaxed">{a}</p>}
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 pb-20">
        <div className="rounded-3xl bg-gradient-to-r from-brand-700 to-accent-700 px-8 py-12 text-center text-white">
          <h2 className="text-2xl md:text-3xl font-extrabold">Siap Mengadakan Acara Zoom Anda?</h2>
          <p className="text-white/80 mt-2 text-sm md:text-base max-w-xl mx-auto">Daftar sekarang dan kirim pemesanan pertama Anda dalam hitungan menit.</p>
          <div className="mt-6 flex justify-center gap-3 flex-wrap">
            <a href="/daftar" className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-700 hover:bg-brand-50">Buat Akun Gratis</a>
            <a href="/kontak" className="rounded-xl border border-white/40 px-6 py-3 text-sm font-bold hover:bg-white/10">Hubungi Kami</a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-300">
        <div className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2.5">
              <img src="/icons/icon-192.png" className="w-8 h-8 rounded-lg" alt="Logo" />
              <span className="font-extrabold text-white">Zoom Rental Platform</span>
            </div>
            <p className="mt-3 text-xs text-slate-400 leading-relaxed">Platform penyewaan layanan Zoom Meeting profesional dengan manajemen jadwal terpusat, pembayaran terverifikasi, dan dukungan operator.</p>
          </div>
          <div>
            <p className="font-bold text-white mb-3">Layanan</p>
            <ul className="space-y-2 text-xs">
              <li><a href="/paket" className="hover:text-white">Paket & Harga</a></li>
              <li><a href="/cara-pemesanan" className="hover:text-white">Cara Pemesanan</a></li>
              <li><a href="/faq" className="hover:text-white">FAQ</a></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-white mb-3">Perusahaan</p>
            <ul className="space-y-2 text-xs">
              <li><a href="/tentang" className="hover:text-white">Tentang Kami</a></li>
              <li><a href="/kontak" className="hover:text-white">Kontak</a></li>
              <li><a href="/syarat-ketentuan" className="hover:text-white">Syarat & Ketentuan</a></li>
              <li><a href="/kebijakan-privasi" className="hover:text-white">Kebijakan Privasi</a></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-white mb-3">Kontak</p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>Email: support@zoomrental.id</li>
              <li>WhatsApp: +62 812-3456-7890</li>
              <li>Jam operasional: 08:00 - 21:00 WIB</li>
              <li>Senin - Sabtu</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-[11px] text-slate-500">© {new Date().getFullYear()} Zoom Rental Platform. Seluruh hak cipta dilindungi.</div>
      </footer>
    </div>
  );
}
