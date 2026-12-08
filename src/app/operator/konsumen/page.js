"use client";
import React, { useEffect, useState } from "react";
import { apiGet } from "@/components/client";
import { Card, CardTitle, Badge, LoadingPage, EmptyState, Input, Table } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

export default function KonsumenOperator() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    apiGet("/api/users?role=CONSUMER&q=" + encodeURIComponent(q)).then((r) => setData(r.users)).catch(() => setData([]));
  }, [q]);
  if (data === null) return <LoadingPage />;
  return (
    <Card>
      <CardTitle subtitle="Daftar konsumen terdaftar beserta jumlah pesanan">Konsumen</CardTitle>
      <Input placeholder="Cari nama / email..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-4">
        {data.length === 0 ? <EmptyState title="Tidak ada konsumen" icon="users" /> : (
          <Table head={["Nama", "Email", "WhatsApp", "Organisasi", "Pesanan", "Terdaftar"]}>
            {data.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="py-2.5 pr-4 font-semibold text-slate-700">{u.name}</td>
                <td className="py-2.5 pr-4 text-slate-500">{u.email}</td>
                <td className="py-2.5 pr-4 text-slate-500">{u.whatsapp || "-"}</td>
                <td className="py-2.5 pr-4 text-slate-500">{u.customerProfile?.organization || "-"}</td>
                <td className="py-2.5 pr-4"><Badge color="blue">{u._count?.bookings || 0}</Badge></td>
                <td className="py-2.5 pr-4 text-xs text-slate-400">{formatDateTime(u.createdAt)}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </Card>
  );
}
