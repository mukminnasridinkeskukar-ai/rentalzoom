"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPut } from "@/components/client";
import { Card, CardTitle, Input, Button, Badge, LoadingPage, useToast } from "@/components/ui";

export default function AkunZoomPage() {
  const toast = useToast();
  const [acc, setAcc] = useState(null);
  const [apiConfigured, setApiConfigured] = useState(false);
  const [f, setF] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    apiGet("/api/admin/zoom-account").then((r) => {
      setAcc(r.account); setApiConfigured(r.apiConfigured);
      setF(r.account || { name: "", email: "", licenseInfo: "", capacityParticipants: 100, concurrencyLimit: 1, status: "ACTIVE", apiEnabled: false, apiAccountId: "", apiClientId: "", apiClientSecret: "", verifiedEmail: "", notes: "" });
    }).catch(() => setAcc(null));
  }, []);
  if (acc === null && f && !f.name) return <LoadingPage />;

  const save = async () => {
    setBusy(true);
    try {
      const r = await apiPut("/api/admin/zoom-account", f);
      toast.success(r.message);
      const fresh = await apiGet("/api/admin/zoom-account");
      setAcc(fresh.account); setApiConfigured(fresh.apiConfigured);
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-5">
      <Card className="lg:col-span-2">
        <CardTitle subtitle="Satu akun Zoom utama mengelola seluruh meeting platform. Password Zoom TIDAK disimpan di sistem.">Akun Zoom Utama</CardTitle>
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Nama Akun" value={f.name || ""} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="Email Akun Zoom" value={f.email || ""} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <Input label="Informasi Lisensi" placeholder="cth: Licensed, 300 peserta" value={f.licenseInfo || ""} onChange={(e) => setF({ ...f, licenseInfo: e.target.value })} />
          <Input label="Kapasitas Peserta" type="number" value={f.capacityParticipants || 100} onChange={(e) => setF({ ...f, capacityParticipants: e.target.value })} />
          <Input label="Batas Meeting Bersamaan (concurrency)" type="number" value={f.concurrencyLimit || 1} onChange={(e) => setF({ ...f, concurrencyLimit: e.target.value })} hint="Sesuaikan dengan lisensi Zoom Anda" />
          <Input label="Email Terverifikasi (host)" value={f.verifiedEmail || ""} onChange={(e) => setF({ ...f, verifiedEmail: e.target.value })} />
          <Input label="Status Akun" value={f.status || "ACTIVE"} onChange={(e) => setF({ ...f, status: e.target.value })} hint="ACTIVE | INACTIVE | MAINTENANCE" />
          <Input label="Catatan" value={f.notes || ""} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        </div>
        <div className="flex justify-end mt-5"><Button onClick={save} loading={busy}>Simpan Pengaturan</Button></div>
      </Card>

      <div className="space-y-5">
        <Card className={apiConfigured ? "border-emerald-300 bg-emerald-50/40" : "border-amber-300 bg-amber-50/40"}>
          <CardTitle subtitle="Integrasi Zoom Server-to-Server OAuth (opsional)">Integrasi Zoom API</CardTitle>
          <div className="flex items-center gap-2 mb-4">
            <Badge color={apiConfigured ? "green" : "amber"}>{apiConfigured ? "Terhubung" : "Mode Manual"}</Badge>
            <span className="text-xs text-slate-500">{apiConfigured ? "Meeting dapat dibuat otomatis saat operator menyiapkan." : "Operator mengelola meeting secara manual (isi Meeting ID, Passcode, Link)."}</span>
          </div>
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <input type="checkbox" checked={f.apiEnabled || false} onChange={(e) => setF({ ...f, apiEnabled: e.target.checked })} /> Aktifkan integrasi Zoom API
            </label>
            <Input label="Zoom Account ID" value={f.apiAccountId || ""} onChange={(e) => setF({ ...f, apiAccountId: e.target.value })} />
            <Input label="Client ID" value={f.apiClientId || ""} onChange={(e) => setF({ ...f, apiClientId: e.target.value })} />
            <Input label="Client Secret" type="password" placeholder={f.apiClientSecret || "Masukkan secret baru"} value={f.apiClientSecretNew || ""} onChange={(e) => setF({ ...f, apiClientSecret: e.target.value })} hint="Disimpan aman, tidak pernah ditampilkan penuh kembali, dan tidak dibagikan ke konsumen." />
          </div>
          <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">Buat Server-to-Server OAuth app di Zoom Marketplace (scope: meeting:write). Jika credentials kosong/tidak valid, sistem otomatis fallback ke mode manual.</p>
        </Card>
        <Card>
          <CardTitle>Keamanan Host</CardTitle>
          <ul className="text-sm text-slate-600 space-y-2 list-disc pl-4">
            <li>Password akun utama Zoom tidak pernah disimpan atau ditampilkan.</li>
            <li>Host Key tidak pernah dibagikan ke konsumen.</li>
            <li>Hak host konsumen diberikan melalui mekanisme assignment HOST/COHOST.</li>
            <li>Meeting dibatasi sesuai <b>concurrency</b> lisensi untuk mencegah tabrakan sesi.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
