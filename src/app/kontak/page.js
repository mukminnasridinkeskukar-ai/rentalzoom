"use client";
import React, { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { apiGet } from "@/components/client";

export default function KontakPage() {
  const [s, setS] = useState({ email: "support@zoomrental.id", whatsapp: "6281234567890", address: "-", operationalHours: "08:00 - 21:00", operationalDays: "Senin - Sabtu" });
  useEffect(() => { apiGet("/api/public/settings").then((r) => setS(r.settings)).catch(() => {}); }, []);
  const wa = String(s.whatsapp || "").replace(/[^0-9]/g, "");
  const items = [
    ["Email", s.email, "mailto:" + s.email, "M10.75 16.82c.3 1.21.4 2.47.27 3.7a1 1 0 01-1.1.86c-4.1-.6-7.8-4.3-8.4-8.4a1 1 0 01.86-1.1c1.23-.13 2.49-.03 3.7.27a1 1 0 01.74.92l.14 2.1 1.63 1.63 2.1.14a1 1 0 01.92.74z", false],
    ["WhatsApp", s.whatsapp, "https://wa.me/" + wa, "M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2z", true],
    ["Alamat", s.address, null, "M12 21s-7-5.5-7-11a7 7 0 1114 0c0 5.5-7 11-7 11z M12 12a2 2 0 100-4 2 2 0 000 4z", false],
  ];
  return (
    <PageShell title="Kontak" subtitle="Hubungi tim kami untuk pertanyaan seputar layanan.">
      <div className="grid md:grid-cols-3 gap-4 max-w-4xl">
        {items.map(([t, v, href, d, external]) => (
          <a key={t} href={href || "#"} target={external ? "_blank" : undefined} className="rounded-2xl bg-white border border-slate-200 p-6 shadow-card block hover:border-brand-300 transition">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>
            </div>
            <p className="font-bold text-slate-700 text-sm">{t}</p>
            <p className="text-sm text-slate-500 mt-1 break-words">{v}</p>
          </a>
        ))}
      </div>
      <div className="mt-6 rounded-2xl bg-white border border-slate-200 p-6 max-w-4xl shadow-card">
        <p className="font-bold text-slate-700">Jam Operasional</p>
        <p className="text-sm text-slate-500 mt-1">{s.operationalDays} • {s.operationalHours} WIB</p>
        <p className="text-xs text-slate-400 mt-2">Untuk bantuan teknis saat meeting berlangsung, gunakan fitur chat pada dashboard atau hubungi WhatsApp operator yang ditugaskan.</p>
      </div>
    </PageShell>
  );
}
