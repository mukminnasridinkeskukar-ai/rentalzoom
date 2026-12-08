"use client";
import React, { useEffect, useState } from "react";
import { apiGet } from "@/components/client";
import { Card, CardTitle, Badge, LoadingPage, EmptyState } from "@/components/ui";
import { formatDate, minutesToHHmm, formatDateTime } from "@/lib/constants";

export default function ZoomLinks() {
  const [data, setData] = useState(null);
  useEffect(() => {
    apiGet("/api/bookings?status=APPROVED").then((r) => setData(r.bookings.filter((b) => b.meeting?.joinUrl))).catch(() => setData([]));
    apiGet("/api/bookings?status=ONGOING").then((r) => setOngoing(r.bookings.filter((b) => b.meeting?.joinUrl))).catch(() => {});
  }, []);
  const [ongoing, setOngoing] = useState([]);

  if (data === null) return <LoadingPage />;
  const all = [...ongoing, ...data];
  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Link, Meeting ID, dan Passcode tersedia setelah pesanan disetujui dan meeting disiapkan operator">Link Zoom Meeting</CardTitle>
        {all.length === 0 ? (
          <EmptyState title="Belum ada link Zoom aktif" description="Link akan muncul di sini setelah pesanan disetujui dan meeting disiapkan." icon="video" />
        ) : (
          <div className="space-y-4">
            {all.map((b) => (
              <div key={b.id} className={`rounded-2xl border p-4 ${b.status === "ONGOING" ? "border-violet-300 bg-violet-50/50" : "border-slate-200"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800">{b.eventName} {b.status === "ONGOING" && <Badge color="violet">Berlangsung</Badge>}</p>
                    <p className="text-xs text-slate-400 font-mono">{b.bookingNumber}</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-600">
                    {b.schedule[0] ? formatDate(b.schedule[0].date) + " • " + minutesToHHmm(b.schedule[0].startMinutes) + " WIB" : ""}
                  </p>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 mt-3">
                  <div className="rounded-xl bg-white border border-slate-200 p-3">
                    <p className="text-[10px] font-bold text-slate-400">MEETING ID</p>
                    <p className="font-mono font-bold text-slate-800">{b.meeting.meetingId}</p>
                  </div>
                  <div className="rounded-xl bg-white border border-slate-200 p-3">
                    <p className="text-[10px] font-bold text-slate-400">PASSCODE</p>
                    <p className="font-mono font-bold text-slate-800">{b.meeting.passcode || "—"}</p>
                  </div>
                  <a href={b.meeting.joinUrl} target="_blank" rel="noreferrer" className="rounded-xl bg-brand-600 text-white p-3 flex items-center justify-center font-bold text-sm hover:bg-brand-700 transition">
                    Gabung Meeting →
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
