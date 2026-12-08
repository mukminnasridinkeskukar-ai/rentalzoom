"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPut } from "@/components/client";
import { Card, CardTitle, Input, Textarea, Button, LoadingPage, useToast } from "@/components/ui";

const GROUPS = [
  { title: "Identitas Aplikasi", keys: [["appName", "Nama Aplikasi"], ["appTagline", "Tagline"], ["logoUrl", "URL Logo"], ["faviconUrl", "URL Favicon"], ["themeColor", "Warna Tema"]] },
  { title: "Informasi Perusahaan", keys: [["companyInfo", "Deskripsi Perusahaan"], ["address", "Alamat"], ["email", "Email"], ["whatsapp", "Nomor WhatsApp"], ["operationalHours", "Jam Operasional"], ["operationalDays", "Hari Operasional"]] },
  { title: "Aturan Booking & Pembayaran", keys: [["reservationTimeoutMinutes", "Batas Reservasi (menit)"], ["bufferMinutes", "Jeda Antarmeeting (menit)"], ["minDurationHours", "Durasi Minimum (jam)"], ["maxDurationHours", "Durasi Maksimum (jam)"], ["dailyBookingLimit", "Batas Pemesanan Harian (0=tanpa batas)"], ["minBookingAheadHours", "Minimal Pesan Sebelum Meeting (jam)"], ["paymentInstructions", "Instruksi Pembayaran"]] },
  { title: "Kebijakan & Dokumen", keys: [["cancellationPolicy", "Kebijakan Pembatalan"], ["terms", "Syarat dan Ketentuan"], ["privacy", "Kebijakan Privasi"]] },
  { title: "Template Pesan WhatsApp / Email", keys: [["whatsappTemplateBooking", "Template: Pesanan Dibuat"], ["whatsappTemplateApproved", "Template: Pesanan Disetujui"], ["emailTemplateBooking", "Template Email: Pesanan Dibuat"]] },
];

export default function PengaturanSistem() {
  const toast = useToast();
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiGet("/api/admin/settings").then((r) => setS(r.settings)).catch(() => setS({})); }, []);
  if (!s) return <LoadingPage />;

  const save = async () => {
    setBusy(true);
    try {
      const r = await apiPut("/api/admin/settings", { settings: s });
      toast.success(r.message);
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      {GROUPS.map((g) => (
        <Card key={g.title}>
          <CardTitle>{g.title}</CardTitle>
          <div className="grid sm:grid-cols-2 gap-3">
            {g.keys.map(([k, label]) => {
              const isLong = ["cancellationPolicy", "terms", "privacy", "paymentInstructions", "whatsappTemplateBooking", "whatsappTemplateApproved", "emailTemplateBooking", "companyInfo"].includes(k);
              return (
                <div key={k} className={isLong ? "sm:col-span-2" : ""}>
                  {isLong ? (
                    <Textarea label={label} rows={3} value={s[k] || ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} />
                  ) : (
                    <Input label={label} value={s[k] || ""} onChange={(e) => setS({ ...s, [k]: e.target.value })} />
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      ))}
      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={save} loading={busy} size="lg" className="shadow-pop">Simpan Semua Pengaturan</Button>
      </div>
      <p className="text-xs text-slate-400">Perubahan harga aturan booking langsung digunakan untuk pemesanan berikutnya. Pesanan yang sudah dikonfirmasi tetap memakai snapshot harga masing-masing.</p>
    </div>
  );
}
