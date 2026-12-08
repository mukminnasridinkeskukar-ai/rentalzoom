"use client";
import React, { useMemo, useState } from "react";
import { Badge } from "./ui";
import { BOOKING_STATUS, minutesToHHmm } from "@/lib/constants";

/**
 * Kalender interaktif: tampilan bulanan, mingguan, harian, dan daftar.
 * props: events (dari /api/availability), blocks, rules, onDayClick
 */
const DOW = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

const statusColor = {
  TAKEN: "bg-slate-300 text-slate-700",
  PENDING_PAYMENT: "bg-amber-400/90 text-amber-950",
  PENDING_APPROVAL: "bg-orange-400/90 text-orange-950",
  APPROVED: "bg-blue-500/90 text-white",
  ONGOING: "bg-violet-500/90 text-white",
  COMPLETED: "bg-emerald-500/80 text-white",
  REJECTED: "bg-red-400/80 text-white",
  CANCELLED: "bg-slate-300 text-slate-600",
  EXPIRED: "bg-slate-200 text-slate-500",
};
const statusLabel = {
  TAKEN: "Terisi", ...Object.fromEntries(Object.entries(BOOKING_STATUS).map(([k, v]) => [k, v.label])),
};
const legend = [
  ["bg-emerald-200", "Tersedia"], ["bg-amber-400", "Menunggu Pembayaran"], ["bg-orange-400", "Menunggu Persetujuan"],
  ["bg-blue-500", "Disetujui"], ["bg-violet-500", "Berlangsung"], ["bg-emerald-500", "Selesai"], ["bg-slate-300", "Terisi/Dibatalkan"], ["bg-slate-100 border border-slate-300", "Maintenance/Libur"],
];

function ymd(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }

export default function CalendarView({ events = [], blocks = [], rules = [], onSelectEvent, compact = false }) {
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [view, setView] = useState("month"); // month | week | day | list
  const [selectedDay, setSelectedDay] = useState(ymd(now));

  const byDate = useMemo(() => {
    const map = {};
    for (const e of events) {
      (map[e.date] = map[e.date] || []).push(e);
    }
    for (const b of blocks) {
      (map[b.date] = map[b.date] || []).push({ ...b, status: "MAINTENANCE", startMinutes: b.startMinutes, endMinutes: b.endMinutes, eventName: b.type === "HOLIDAY" ? "Hari Libur" : "Maintenance" });
    }
    return map;
  }, [events, blocks]);

  const ruleFor = (dateStr) => {
    const d = new Date(dateStr + "T00:00:00");
    return rules.find((r) => r.dayOfWeek === d.getDay());
  };

  // Month grid
  const grid = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const startDow = first.getDay();
    const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(ymd(new Date(cursor.y, cursor.m, d)));
    return cells;
  }, [cursor]);

  // Week rows for week view (7 days around selected)
  const weekDays = useMemo(() => {
    const base = new Date(selectedDay + "T00:00:00");
    const dow = base.getDay();
    const monday = new Date(base); monday.setDate(base.getDate() - ((dow + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return ymd(d); });
  }, [selectedDay]);

  const dayEvents = (date) => (byDate[date] || []).sort((a, b) => a.startMinutes - b.startMinutes);

  const EventChip = ({ e, small }) => (
    <button
      onClick={(ev) => { ev.stopPropagation(); onSelectEvent?.(e); }}
      className={`block w-full text-left rounded-lg px-1.5 py-1 text-[10px] font-semibold truncate transition hover:opacity-80 ${statusColor[e.status] || "bg-slate-200 text-slate-600"}`}
      title={`${e.eventName || "Terisi"} • ${minutesToHHmm(e.startMinutes)}-${minutesToHHmm(e.endMinutes)}${e.bookingNumber ? " • " + e.bookingNumber : ""}`}>
      {minutesToHHmm(e.startMinutes)} {e.mine ? "★ " : ""}{e.eventName || statusLabel[e.status] || "Terisi"}
    </button>
  );

  const isToday = (date) => date === ymd(now);
  const isClosed = (date) => { const r = ruleFor(date); return r && !r.isOpen; };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setCursor(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <p className="font-bold text-slate-800 text-sm min-w-[130px] text-center">{MONTHS[cursor.m]} {cursor.y}</p>
          <button onClick={() => setCursor(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
          <button onClick={() => { setCursor({ y: now.getFullYear(), m: now.getMonth() }); setSelectedDay(ymd(now)); }} className="text-xs font-semibold text-brand-600 hover:underline ml-1">Hari ini</button>
        </div>
        <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
          {[["month", "Bulanan"], ["week", "Mingguan"], ["day", "Harian"], ["list", "Daftar"]].map(([v, l]) => (
            <button key={v} onClick={() => setView(v)} className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${view === v ? "bg-white shadow-sm text-brand-700" : "text-slate-500"}`}>{l}</button>
          ))}
        </div>
      </div>

      {!compact && (
        <div className="flex flex-wrap gap-2.5 mb-4 bg-white border border-slate-200 rounded-2xl p-3">
          {legend.map(([c, l]) => (
            <span key={l} className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
              <span className={`w-3 h-3 rounded ${c}`} /> {l}
            </span>
          ))}
        </div>
      )}

      {view === "month" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-100">
            {DOW.map((d, i) => <div key={d} className={`py-2 text-center text-[11px] font-bold ${i === 0 ? "text-red-400" : "text-slate-500"}`}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {grid.map((date, idx) => {
              if (!date) return <div key={idx} className="min-h-[84px] bg-slate-50/60 border-r border-b border-slate-100" />;
              const evs = dayEvents(date);
              const day = Number(date.slice(8));
              const closed = isClosed(date);
              return (
                <div key={date} onClick={() => { setSelectedDay(date); setView("day"); }}
                  className={`min-h-[84px] border-r border-b border-slate-100 p-1.5 cursor-pointer transition hover:bg-brand-50/50 ${isToday(date) ? "bg-brand-50/70" : ""}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full ${isToday(date) ? "bg-brand-600 text-white" : "text-slate-700"}`}>{day}</span>
                    {closed && <span className="text-[9px] font-bold text-red-400">Tutup</span>}
                  </div>
                  <div className="space-y-1 mt-1">
                    {evs.slice(0, 3).map((e, i) => <EventChip key={i} e={e} />)}
                    {evs.length > 3 && <span className="text-[9px] text-slate-400 font-semibold">+{evs.length - 3} lainnya</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <div className="grid grid-cols-7 min-w-[700px]">
            {weekDays.map((date, i) => {
              const evs = dayEvents(date);
              return (
                <div key={date} className={`border-r border-b border-slate-100 last:border-r-0 ${isToday(date) ? "bg-brand-50/60" : ""}`}>
                  <div className="text-center py-2 border-b border-slate-100 bg-slate-50/50">
                    <p className="text-[10px] font-semibold text-slate-400">{DOW[new Date(date + "T00:00:00").getDay()]}</p>
                    <p className={`text-sm font-bold ${isToday(date) ? "text-brand-600" : "text-slate-700"}`}>{Number(date.slice(8))}</p>
                  </div>
                  <div className="p-1.5 space-y-1 min-h-[150px]">
                    {evs.map((e, j) => <EventChip key={j} e={e} />)}
                    {!evs.length && <p className="text-[10px] text-slate-300 text-center py-4">Kosong</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "day" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="font-bold text-slate-700 text-sm">{new Date(selectedDay + "T00:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            <div className="flex gap-1">
              <button onClick={() => { const d = new Date(selectedDay + "T00:00:00"); d.setDate(d.getDate() - 1); setSelectedDay(ymd(d)); }} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg></button>
              <button onClick={() => { const d = new Date(selectedDay + "T00:00:00"); d.setDate(d.getDate() + 1); setSelectedDay(ymd(d)); }} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg></button>
            </div>
          </div>
          {(() => {
            const evs = dayEvents(selectedDay);
            const r = ruleFor(selectedDay);
            if (r && !r.isOpen) return <p className="text-sm text-red-500 font-semibold py-6 text-center">Hari ini tutup untuk pemesanan</p>;
            if (!evs.length) return <p className="text-sm text-slate-400 py-6 text-center">Belum ada jadwal — semua slot tersedia {r ? `(${r.openTime}-${r.closeTime})` : ""}</p>;
            return (
              <div className="divide-y divide-slate-100">
                {evs.map((e, i) => (
                  <div key={i} className="flex items-center gap-3 py-2.5">
                    <span className="text-xs font-bold text-slate-500 w-24 shrink-0">{minutesToHHmm(e.startMinutes)} - {minutesToHHmm(e.endMinutes)}</span>
                    <Badge color={e.status === "MAINTENANCE" ? "gray" : (BOOKING_STATUS[e.status]?.color || "gray")}>{e.eventName}{e.bookingNumber ? ` • ${e.bookingNumber}` : ""}</Badge>
                    {e.customer && <span className="text-xs text-slate-400 ml-auto">{e.customer}</span>}
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {view === "list" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          {(() => {
            const list = events.filter((e) => e.date >= ymd(now)).sort((a, b) => (a.date + a.startMinutes).localeCompare(b.date + b.startMinutes)).slice(0, 30);
            if (!list.length) return <p className="text-sm text-slate-400 py-6 text-center">Tidak ada jadwal mendatang</p>;
            return (
              <div className="divide-y divide-slate-100">
                {list.map((e, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2 py-2.5">
                    <span className="text-xs font-semibold text-slate-500 w-28 shrink-0">{new Date(e.date + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" })} • {minutesToHHmm(e.startMinutes)}</span>
                    <span className="text-sm font-semibold text-slate-700 flex-1 min-w-[140px] truncate">{e.eventName}</span>
                    {e.bookingNumber && <span className="text-[11px] text-slate-400">{e.bookingNumber}</span>}
                    <Badge color={BOOKING_STATUS[e.status]?.color || "gray"}>{statusLabel[e.status] || e.status}</Badge>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
