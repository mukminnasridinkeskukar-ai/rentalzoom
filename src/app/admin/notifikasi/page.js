"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPost } from "@/components/client";
import { Card, CardTitle, Button, Input, Select, Textarea, LoadingPage, useToast } from "@/components/ui";

export default function BroadcastNotifikasi() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ targetRole: "ALL", title: "", message: "", type: "INFO" });
  const submit = async () => {
    setBusy(true);
    try {
      const r = await apiPost("/api/notifications", f);
      toast.success(r.message);
      setF({ targetRole: "ALL", title: "", message: "", type: "INFO" });
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  return (
    <Card>
      <CardTitle subtitle="Kirim notifikasi ke seluruh pengguna atau per peran. Template pesan WhatsApp/email yang lebih lengkap diatur di Pengaturan Sistem.">Broadcast Notifikasi</CardTitle>
      <div className="grid sm:grid-cols-2 gap-3 max-w-2xl">
        <Select label="Tujuan" value={f.targetRole} onChange={(e) => setF({ ...f, targetRole: e.target.value })}>
          <option value="ALL">Semua Pengguna</option>
          <option value="CONSUMER">Hanya Konsumen</option>
          <option value="OPERATOR">Hanya Operator</option>
        </Select>
        <Select label="Tipe" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
          <option value="INFO">Informasi</option>
          <option value="SUCCESS">Sukses</option>
          <option value="WARNING">Peringatan</option>
          <option value="DANGER">Penting</option>
        </Select>
        <div className="sm:col-span-2"><Input label="Judul *" placeholder="cth: Maintenance Sistem" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div className="sm:col-span-2"><Textarea label="Isi Pesan *" rows={4} placeholder="Tulis pesan notifikasi..." value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></div>
      </div>
      <div className="mt-4"><Button onClick={submit} loading={busy}>Kirim Broadcast</Button></div>
    </Card>
  );
}
