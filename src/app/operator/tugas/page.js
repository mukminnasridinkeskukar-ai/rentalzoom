"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, Badge, Button, LoadingPage, EmptyState, Tabs, useToast } from "@/components/ui";
import { TASK_TYPE, formatDate, minutesToHHmm, formatDateTime } from "@/lib/constants";

const STATUS_COLORS = { ASSIGNED: "amber", IN_PROGRESS: "blue", DONE: "green", CANCELLED: "gray" };
const STATUS_LABELS = { ASSIGNED: "Ditugaskan", IN_PROGRESS: "Dikerjakan", DONE: "Selesai", CANCELLED: "Batal" };

export default function TugasOperator() {
  const toast = useToast();
  const [me, setMe] = useState(null);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("active");
  useEffect(() => {
    apiGet("/api/auth/me").then((r) => setMe(r.user)).catch(() => {});
    apiGet("/api/bookings").then((r) => setData(r.bookings.filter((b) => (b.assignments || []).length > 0))).catch(() => setData([]));
  }, []);
  if (data === null || !me) return <LoadingPage />;

  const mine = data.map((b) => ({
    booking: b,
    tasks: b.assignments.filter((a) => a.operatorId === me.id),
  })).filter((x) => x.tasks.length > 0);

  const allTasks = mine.flatMap((x) => x.tasks.map((t) => ({ ...t, booking: x.booking })));
  const active = allTasks.filter((t) => ["ASSIGNED", "IN_PROGRESS"].includes(t.status));
  const done = allTasks.filter((t) => ["DONE", "CANCELLED"].includes(t.status));
  const list = tab === "active" ? active : done;

  const setStatus = async (t, status) => {
    try {
      await apiPatch("/api/bookings/" + t.booking.id, status === "IN_PROGRESS" ? { action: "noop" } : {});
    } catch {}
    // assignment status diubah langsung via endpoint tugas
    try {
      const r = await apiPatch("/api/tasks/" + t.id, { status });
      toast.success(r.message || "Status tugas diperbarui");
      load();
    } catch (e) { toast.error(e.message); }
  };
  const load = () => apiGet("/api/bookings").then((r) => setData(r.bookings.filter((b) => (b.assignments || []).length > 0))).catch(() => {});

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle={me.operatorProfile ? `Tugas selesai (profil): ${me.operatorProfile.completedTasks}` : undefined}>Tugas Operator</CardTitle>
        <Tabs tabs={[{ value: "active", label: `Aktif (${active.length})` }, { value: "done", label: `Selesai (${done.length})` }]} active={tab} onChange={setTab} />
      </Card>
      {list.length === 0 ? <Card><EmptyState title="Tidak ada tugas" icon="clipboard" /></Card> : (
        <div className="space-y-3">
          {list.map((t) => (
            <div key={t.id} className="bg-white rounded-2xl border border-slate-200 shadow-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-800">{t.booking.eventName}</p>
                  <p className="text-xs text-slate-400 font-mono">{t.booking.bookingNumber} • {t.booking.user?.name}</p>
                </div>
                <Badge color={STATUS_COLORS[t.status]}>{STATUS_LABELS[t.status]}</Badge>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-slate-600">
                <span className="font-semibold text-accent-700">{TASK_TYPE[t.taskType]}</span>
                {t.booking.schedule[0] && <span>{formatDate(t.booking.schedule[0].date)} • {minutesToHHmm(t.booking.schedule[0].startMinutes)} WIB</span>}
                {t.note && <span className="text-xs text-slate-400">Catatan: {t.note}</span>}
              </div>
              {t.status === "ASSIGNED" && (
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" onClick={() => setStatus(t, "IN_PROGRESS")}>Mulai Kerjakan</Button>
                </div>
              )}
              {t.status === "IN_PROGRESS" && (
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="success" onClick={() => setStatus(t, "DONE")}>Tandai Selesai</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
