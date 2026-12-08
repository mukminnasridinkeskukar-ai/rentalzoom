"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/components/client";
import { Card, Badge, Button, LoadingPage } from "@/components/ui";
import { formatRupiah } from "@/lib/constants";

export default function PaketKonsumen() {
  const [pkgs, setPkgs] = useState(null);
  const [addons, setAddons] = useState([]);
  useEffect(() => {
    apiGet("/api/packages").then((r) => setPkgs(r.packages)).catch(() => setPkgs([]));
    apiGet("/api/addons").then((r) => setAddons(r.addons)).catch(() => {});
  }, []);
  if (!pkgs) return <LoadingPage />;
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
        {pkgs.map((p) => (
          <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800">{p.name}</h3>
              {!p.isActive && <Badge color="gray">Nonaktif</Badge>}
            </div>
            <p className="text-xs text-slate-500 mt-1 flex-1">{p.description}</p>
            <p className="mt-3 text-xl font-extrabold text-brand-700">{formatRupiah(p.basePrice)}</p>
            <p className="text-[11px] text-slate-400">{p.baseDurationHours} jam • +{formatRupiah(p.extraHourPrice)}/jam • maks {p.maxParticipants} peserta</p>
            <ul className="mt-3 space-y-1.5">
              {(p.features || []).map((f, i) => <li key={i} className="text-[11px] text-slate-600 flex gap-1.5"><span className="text-emerald-500">✓</span>{f}</li>)}
            </ul>
            <Link href="/app/pesan"><Button size="sm" className="mt-4 w-full">Pesan Paket Ini</Button></Link>
          </div>
        ))}
      </div>
      <Card>
        <h3 className="font-bold text-slate-800 mb-3">Layanan Tambahan</h3>
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
          {addons.map((a) => (
            <div key={a.id} className="rounded-xl bg-slate-50 border border-slate-200 p-4">
              <p className="font-bold text-slate-700 text-sm">{a.name}</p>
              <p className="text-xs text-slate-500 mt-1">{a.description}</p>
              <p className="mt-2 font-bold text-accent-700 text-sm">{formatRupiah(a.price)}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
