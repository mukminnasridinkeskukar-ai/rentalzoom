"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch } from "@/components/client";
import { Card, CardTitle, Input, Button, useToast, Badge } from "@/components/ui";
import { useRegisterSW, InstallPwaButton } from "@/components/client";

export default function ProfilKonsumen() {
  useRegisterSW();
  const toast = useToast();
  const [me, setMe] = useState(null);
  const [f, setF] = useState({ name: "", whatsapp: "", organization: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    apiGet("/api/auth/me").then((r) => {
      setMe(r.user);
      setF({ name: r.user.name || "", whatsapp: r.user.whatsapp || "", organization: r.user.customerProfile?.organization || "" });
    });
  }, []);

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

  if (!me) return null;
  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Card>
        <CardTitle subtitle={`${me.email} • Bergabung ${new Date(me.createdAt).toLocaleDateString("id-ID")}`}>Profil Saya <Badge color="green" className="ml-2">Konsumen</Badge></CardTitle>
        <div className="space-y-3">
          <Input label="Nama Lengkap" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="Nomor WhatsApp" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <Input label="Nama Organisasi" value={f.organization} onChange={(e) => setF({ ...f, organization: e.target.value })} />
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
          <CardTitle subtitle="Pasang aplikasi di layar utama HP/tablet Anda (PWA)">Aplikasi Mobile</CardTitle>
          <p className="text-sm text-slate-500 mb-3">Tidak perlu mengunduh APK. Klik tombol di bawah untuk memasang aplikasi dari browser Chrome/Safari.</p>
          <InstallPwaButton className="!bg-brand-600" />
        </Card>
        <Card>
          <CardTitle>Bantuan</CardTitle>
          <p className="text-sm text-slate-500">Butuh bantuan terkait pesanan? Hubungi operator melalui WhatsApp yang tertera pada detail pesanan atau kunjungi <a href="/app/bantuan" className="text-brand-600 font-semibold">halaman bantuan</a>.</p>
        </Card>
      </div>
    </div>
  );
}
