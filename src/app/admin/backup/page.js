"use client";
import React, { useEffect, useState } from "react";
import { apiGet, downloadUrl } from "@/components/client";
import { Card, CardTitle, Button, LoadingPage, useToast, Badge } from "@/components/ui";

export default function BackupPage() {
  const toast = useToast();
  const [counts, setCounts] = useState(null);
  useEffect(() => { apiGet("/api/admin/backup").then((r) => setCounts(r.counts)).catch(() => setCounts({})); }, []);
  if (!counts) return <LoadingPage />;

  const download = async () => {
    try {
      const res = await fetch("/api/admin/backup?download=1");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      downloadUrl(url, `backup-zoom-rental-${new Date().toISOString().slice(0, 10)}.json`);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      toast.success("Backup database diunduh (JSON)");
    } catch (e) { toast.error(e.message); }
  };

  const labels = {
    users: "Pengguna", zoomPackages: "Paket", addonServices: "Layanan Tambahan", bookings: "Pesanan",
    bookingAddons: "Layanan Pesanan", bookingSchedules: "Jadwal Pesanan", zoomMeetings: "Zoom Meeting",
    payments: "Pembayaran", bankAccounts: "Rekening Bank", invoices: "Invoice", virtualBackgrounds: "Virtual Background",
    operatorAssignments: "Tugas Operator", notifications: "Notifikasi", systemSettings: "Pengaturan Sistem",
    activityLogs: "Activity Log", refunds: "Refund", coupons: "Kupon", availabilityRules: "Aturan Ketersediaan",
    maintenanceSchedules: "Jadwal Khusus", bookingStatusLogs: "Riwayat Status Pesanan",
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle subtitle="Ekspor seluruh isi database sebagai berkas JSON — password tidak disertakan">Backup & Pengelolaan Data</CardTitle>
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <Button onClick={download} size="lg">Unduh Backup Lengkap (JSON)</Button>
          <span className="text-xs text-slate-400">Disarankan rutin (mingguan) dan sebelum perubahan besar.</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {Object.entries(counts).map(([k, v]) => (
            <div key={k} className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-[10px] font-bold text-slate-400 tracking-wide uppercase">{labels[k] || k}</p>
              <p className="text-lg font-extrabold text-slate-800">{v}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <CardTitle>Cara Pemulihan (Restore)</CardTitle>
        <ul className="text-sm text-slate-600 list-disc pl-5 space-y-1.5">
          <li>Berkas backup berformat JSON berisi semua tabel termasuk snapshot harga dan riwayat status pesanan.</li>
          <li>Untuk memindahkan ke PostgreSQL produksi: sesuaikan <code className="font-mono text-xs bg-slate-100 px-1 rounded">prisma/schema.prisma</code> (provider <code className="font-mono text-xs">"postgresql"</code>), jalankan migrasi, lalu impor data dengan script Prisma.</li>
          <li>Selalu jalankan backup sebelum upgrade versi atau perubahan skema database.</li>
        </ul>
      </Card>
    </div>
  );
}
