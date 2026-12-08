"use client";
import React, { useEffect, useState } from "react";
import { apiGet } from "@/components/client";
import { Card, CardTitle, Badge, Input, LoadingPage, EmptyState, Table } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

export default function ActivityLogPage() {
  const [logs, setLogs] = useState(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => {
      apiGet("/api/admin/activity-logs?q=" + encodeURIComponent(q)).then((r) => setLogs(r.logs)).catch(() => setLogs([]));
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  if (logs === null) return <LoadingPage />;
  return (
    <Card>
      <CardTitle subtitle="Audit seluruh aktivitas penting pengguna (audit log)">Activity Log</CardTitle>
      <Input placeholder="Cari aksi / entitas / nama pengguna..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-4">
        {logs.length === 0 ? <EmptyState title="Belum ada aktivitas tercatat" icon="history" /> : (
          <Table head={["Waktu", "Pengguna", "Aksi", "Entitas", "Detail"]}>
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50">
                <td className="py-2.5 pr-4 text-xs text-slate-400 whitespace-nowrap">{formatDateTime(l.createdAt)}</td>
                <td className="py-2.5 pr-4 font-semibold text-slate-700">{l.user?.name || "sistem"}<span className="block text-[10px] text-slate-400">{l.user?.role || ""}</span></td>
                <td className="py-2.5 pr-4"><Badge color={{ LOGIN: "blue", LOGOUT: "gray", REGISTRASI: "green", CREATE_BOOKING: "green", VERIFY_PAYMENT_OK: "green", VERIFY_PAYMENT_REJECT: "red", APPROVE_BOOKING: "green", REJECT_BOOKING: "red", UPDATE_SETTINGS: "purple", BACKUP_DATABASE: "purple" }[l.action] || "blue"}>{l.action}</Badge></td>
                <td className="py-2.5 pr-4 text-xs text-slate-500 font-mono">{l.entity || "-"}</td>
                <td className="py-2.5 pr-4 text-xs text-slate-500 max-w-[280px] truncate">{l.meta || "-"}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </Card>
  );
}
