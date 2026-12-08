"use client";
import React, { useEffect, useState } from "react";
import { PageShell } from "@/components/PageShell";
import { apiGet } from "@/components/client";
import { formatRupiah } from "@/lib/constants";

export default function PaketPage() {
  const [pkgs, setPkgs] = useState(null);
  const [addons, setAddons] = useState([]);
  useEffect(() => {
    apiGet("/api/packages").then((r) => setPkgs(r.packages)).catch(() => setPkgs([]));
    apiGet("/api/addons").then((r) => setAddons(r.addons)).catch(() => {});
  }, []);
  return (
    <PageShell title="Paket & Harga" subtitle="Pilih paket sesuai kebutuhan acara Anda. Biaya tambahan durasi dan layanan opsional dihitung transparan sebelum checkout." active="/paket">
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-5">
        {(pkgs || []).map((p) => (
          <div key={p.id} className={`relative rounded-3xl border p-6 flex flex-col bg-white shadow-card ${p.badge === "Terpopuler" ? "border-brand-400 ring-2 ring-brand-100" : "border-slate-200"}`}>
            {p.badge && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent-600 text-white text-[11px] font-bold px-3 py-1">{p.badge}</span>}
            <h3 className="text-lg font-extrabold text-slate-800">{p.name}</h3>
            <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{p.description}</p>
            <div className="mt-4">
              <p className="text-2xl font-extrabold text-brand-700">{formatRupiah(p.basePrice)}</p>
              <p className="text-[11px] text-slate-400">/ {p.baseDurationHours} jam • +{formatRupiah(p.extraHourPrice)}/jam berikutnya</p>
              <p className="text-[11px] text-slate-400">Hingga {p.maxParticipants} peserta</p>
            </div>
            <ul className="mt-4 space-y-2 flex-1">
              {(p.features || []).map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <svg className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>{f}
                </li>
              ))}
            </ul>
            <a href="/daftar" className="mt-6 inline-flex justify-center rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-700">Pilih Paket</a>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-extrabold text-slate-800 mt-14 mb-5">Layanan Tambahan</h2>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {addons.map((a) => (
          <div key={a.id} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-card">
            <p className="font-bold text-slate-700 text-sm">{a.name}</p>
            <p className="text-xs text-slate-500 mt-1">{a.description}</p>
            <p className="mt-3 font-extrabold text-accent-700">{formatRupiah(a.price)} <span className="text-[11px] font-medium text-slate-400">/ acara</span></p>
          </div>
        ))}
      </div>
    </PageShell>
  );
}
