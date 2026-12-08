"use client";
import React, { useEffect, useState } from "react";
import { apiGet, InstallPwaButton } from "@/components/client";
import { formatRupiah } from "@/lib/constants";

export function PageShell({ title, subtitle, children, active = "" }) {
  const [app, setApp] = useState({ appName: "Zoom Rental Platform", whatsapp: "6281234567890", email: "support@zoomrental.id", operationalHours: "08:00 - 21:00", operationalDays: "Senin - Sabtu", address: "" });
  useEffect(() => { apiGet("/api/public/settings").then((r) => setApp(r.settings)).catch(() => {}); }, []);
  const links = [
    ["/paket", "Paket"], ["/cara-pemesanan", "Cara Pemesanan"], ["/faq", "FAQ"], ["/kontak", "Kontak"], ["/tentang", "Tentang"],
  ];
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/icons/icon-192.png" className="w-9 h-9 rounded-xl" alt="Logo" />
            <span className="font-extrabold text-slate-800">Zoom Rental <span className="text-brand-600">Platform</span></span>
          </a>
          <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-slate-600">
            {links.map(([href, label]) => (
              <a key={href} href={href} className={`hover:text-brand-600 ${active === href ? "text-brand-600" : ""}`}>{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href="/login" className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Masuk</a>
            <a href="/daftar" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700">Daftar</a>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10">
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-800">{title}</h1>
        {subtitle && <p className="text-slate-500 mt-2 max-w-2xl">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </main>
      <footer className="bg-slate-900 text-slate-400">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-wrap items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} {app.appName}</p>
          <div className="flex gap-4">
            <a href="/syarat-ketentuan" className="hover:text-white">Syarat & Ketentuan</a>
            <a href="/kebijakan-privasi" className="hover:text-white">Kebijakan Privasi</a>
            <a href="/kontak" className="hover:text-white">Kontak</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
