"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, Badge, Button, LoadingPage, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

const TYPE_COLORS = { INFO: "blue", SUCCESS: "green", WARNING: "amber", DANGER: "red" };

export default function NotifikasiKonsumen() {
  const [items, setItems] = useState(null);
  const load = () => apiGet("/api/notifications").then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);
  if (!items) return <LoadingPage />;
  const unread = items.filter((n) => !n.isRead).length;
  return (
    <Card>
      <CardTitle subtitle={`${unread} belum dibaca`} action={
        unread > 0 ? <Button size="sm" variant="outline" onClick={async () => { await apiPatch("/api/notifications", { all: true }); load(); }}>Tandai Semua Dibaca</Button> : null
      }>Notifikasi</CardTitle>
      {items.length === 0 ? <EmptyState title="Belum ada notifikasi" icon="bell" /> : (
        <div className="divide-y divide-slate-100">
          {items.map((n) => (
            <div key={n.id} className={`py-3.5 flex items-start gap-3 ${!n.isRead ? "bg-brand-50/30 -mx-2 px-2 rounded-xl" : ""}`}>
              <Badge color={TYPE_COLORS[n.type] || "blue"}>{n.type}</Badge>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-700">{n.title}</p>
                <p className="text-sm text-slate-500 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-1">{formatDateTime(n.createdAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                {n.link && <a href={n.link} onClick={async () => { await apiPatch("/api/notifications", { id: n.id }); }} className="text-xs font-bold text-brand-600 hover:underline">Buka</a>}
                {!n.isRead && <button onClick={async () => { await apiPatch("/api/notifications", { id: n.id }); load(); }} className="text-[11px] text-slate-400 hover:text-slate-600">tandai dibaca</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
