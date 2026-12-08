"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, Input, Button, Textarea, useToast, Badge } from "@/components/ui";
import { InstallPwaButton } from "@/components/client";

export default function ProfilOperator() {
  const toast = useToast();
  const [me, setMe] = useState(null);
  const [f, setF] = useState({ name: "", whatsapp: "", skills: "", workSchedule: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    apiGet("/api/auth/me").then((r) => {
      setMe(r.user);
      setF({ name: r.user.name || "", whatsapp: r.user.whatsapp || "", skills: r.user.operatorProfile?.skills || "", workSchedule: r.user.operatorProfile?.workSchedule || "" });
    });
  }, []);
  if (!me) return null;

  const save = async () => {
    setBusy(true);
    try {
      await apiPatch("/api/auth/profile", f);
      toast.success("Profil diperbarui");
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const changePw = async () => {
    setBusy(true);
    try {
      await apiPatch("/api/auth/profile", pw);
      toast.success("Password berhasil diubah");
      setPw({ currentPassword: "", newPassword: "" });
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Card>
        <CardTitle subtitle={`${me.email} • Tugas selesai: ${me.operatorProfile?.completedTasks || 0}`}>Profil Operator <Badge color="blue" className="ml-2">Operator</Badge></CardTitle>
        <div className="space-y-3">
          <Input label="Nama Lengkap" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="Nomor WhatsApp" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <Input label="Keahlian (pisahkan koma)" placeholder="cth: host zoom, desain, troubleshooting" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} />
          <Textarea label="Jadwal Kerja" rows={2} placeholder="cth: Senin-Jumat 08:00-17:00, Sabtu 08:00-12:00" value={f.workSchedule} onChange={(e) => setF({ ...f, workSchedule: e.target.value })} />
          <Button onClick={save} loading={busy}>Simpan Perubahan</Button>
        </div>
      </Card>
      <div className="space-y-5">
        <Card>
          <CardTitle>Ganti Password</CardTitle>
          <div className="space-y-3">
            <Input label="Password Saat Ini" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            <Input label="Password Baru (min. 6 karakter)" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            <Button variant="outline" onClick={changePw} loading={busy}>Ubah Password</Button>
          </div>
        </Card>
        <Card>
          <CardTitle subtitle="Pasang aplikasi di layar utama (PWA)">Aplikasi Mobile</CardTitle>
          <InstallPwaButton className="!bg-brand-600" />
        </Card>
      </div>
    </div>
  );
}
