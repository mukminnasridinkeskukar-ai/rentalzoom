"use client";
import React, { useEffect, useState } from "react";
import CalendarView from "@/components/CalendarView";
import { apiGet } from "@/components/client";
import { Card, CardTitle, LoadingPage } from "@/components/ui";

export default function KalenderOperator() {
  const [data, setData] = useState(null);
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const in60 = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    apiGet(`/api/availability?from=${today}&to=${in60}`).then(setData).catch(() => setData({ events: [], blocks: [], rules: [], settings: {} }));
  }, []);
  if (!data) return <LoadingPage />;
  return (
    <Card>
      <CardTitle subtitle="Semua jadwal Zoom konsumen — periksa ketersediaan sebelum menyetujui pesanan">Kalender Zoom</CardTitle>
      <CalendarView events={data.events} blocks={data.blocks} rules={data.rules} />
    </Card>
  );
}
