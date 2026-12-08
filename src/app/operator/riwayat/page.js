"use client";
import React, { useEffect, useState } from "react";
import { apiGet } from "@/components/client";
import { Card, CardTitle, Badge, LoadingPage, EmptyState, StatCard } from "@/components/ui";
import { formatDateTime, formatDate, minutesToHHmm } from "@/lib/constants";

export default function RiwayatOperator() {
  const [me, setMe] = useState(null);
  const [data, setData] = useState(null);
  useEffect(() => {
    apiGet("/api/auth/me").then((r) => setMe(r.user)).catch(() => {});
    apiGet("/api/bookings").then((r) => setData(r.bookings)).catch(() => setData([]));
  }, []);
  if (!me || data === null) return <LoadingPage />;

  const myTasks = data.flatMap((b) => b.assignments.filter((a) => a.operatorId === me.id).map((a) => ({ ...a, booking: b })));
  const done = myTasks.filter((t) => t.status === "DONE");
  const active = myTasks.filter((t) => ["ASSIGNED", "IN_PROGRESS"].includes(t.status));
  const meetingsCompleted = data.filter((b) => b.status === "COMPLETED" && (b.assignments || []).some((a) => a.operatorId === me.id));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Tugas Selesai" value={done.length} icon="check" color="green" />
        <StatCard label="Tugas Aktif" value={active.length} icon="clock" color="amber" />
        <StatCard label="Meeting Ditangani" value={meetingsCompleted.length} icon="video" color="blue" />
        <StatCard label="Skor Profil" value={me.operatorProfile?.completedTasks || 0} icon="chart" color="purple" sub="catatan kinerja" />
      </div>
      <Card>
        <CardTitle>Riwayat Pekerjaan</CardTitle>
        {myTasks.length === 0 ? <EmptyState title="Belum ada riwayat pekerjaan" icon="history" /> : (
          <div className="divide-y divide-slate-100">
            {myTasks.sort((a, b) => (b.finishedAt || b.createdAt || "").localeCompare(a.finishedAt || a.createdAt || "")).map((t) => (
              <div key={t.id} className="py-3 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[200px]">
                  <p className="text-sm font-bold text-slate-700">{t.booking.eventName} <span className="font-mono text-xs text-slate-400">{t.booking.bookingNumber}</span></p>
                  <p className="text-xs text-slate-400">{formatDate(t.booking.schedule?.[0]?.date || "")} • {minutesToHHmm(t.booking.schedule?.[0]?.startMinutes || 0)}</p>
                </div>
                <Badge color={{ ASSIGNED: "amber", IN_PROGRESS: "blue", DONE: "green", CANCELLED: "gray" }[t.status]}>{t.status}</Badge>
                <span className="text-xs text-slate-400">{t.finishedAt ? "Selesai " + formatDateTime(t.finishedAt) : "Dibuat " + formatDateTime(t.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
