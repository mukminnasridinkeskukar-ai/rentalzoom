"use client";
import React, { useEffect, useState } from "react";
import CalendarView from "@/components/CalendarView";
import { apiGet } from "@/components/client";
import { Card, CardTitle, LoadingPage } from "@/components/ui";

export default function KalenderKonsumen() {
  const [data, setData] = useState(null);
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const in60 = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    apiGet(`/api/availability?from=${today}&to=${in60}`).then(setData).catch(() => setData({ events: [], blocks: [], rules: [], settings: {} }));
  }, []);
  if (!data) return <LoadingPage />;
  return (
    <Card>
      <CardTitle subtitle="Slot bergaris = terisi. Warna menunjukkan status pesanan. Klik tanggal untuk detail hari.">Kalender Ketersediaan Jadwal</CardTitle>
      <CalendarView events={data.events} blocks={data.blocks} rules={data.rules}
        onSelectEvent={(e) => { if (e.bookingNumber && e.mine) window.location.href = "/app/pesanan"; }} />
      <div className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <p className="text-[10px] font-bold text-slate-400 tracking-wide">JAM OPERASIONAL</p>
          <p className="font-semibold text-slate-700">{data.settings.operationalHours || "-"} WIB</p>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <p className="text-[10px] font-bold text-slate-400 tracking-wide">HARI OPERASIONAL</p>
          <p className="font-semibold text-slate-700">{data.settings.operationalDays || "-"}</p>
        </div>
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
          <p className="text-[10px] font-bold text-slate-400 tracking-wide">ATURAN</p>
          <p className="font-semibold text-slate-700">Durasi {data.settings.minDurationHours}-{data.settings.maxDurationHours} jam • jeda {data.settings.bufferMinutes} menit</p>
        </div>
      </div>
    </Card>
  );
}
