"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/components/client";
import { Card, CardTitle, StatCard, Badge, Button, LoadingPage, EmptyState } from "@/components/ui";
import { BOOKING_STATUS, formatRupiah, formatDate, minutesToHHmm, formatDateTime } from "@/lib/constants";

export default function OperatorHome() {
  const [data, setData] = useState(null);
  useEffect(() => {
    Promise.all([apiGet("/api/bookings"), apiGet("/api/operators")])
      .then(([bookings, ops]) => {
        setData({ bookings: bookings.bookings, operators: ops.users, today: new Date().toISOString().slice(0, 10) });
      })
      .catch(() => setData({ bookings: [], operators: [], today: "" }));
  }, []);
  if (!data) return <LoadingPage />;
  const { bookings, today } = data;

  const byStatus = (s) => bookings.filter((b) => b.status === s);
  const todayMeetings = bookings.filter((b) =>
    ["APPROVED", "ONGOING"].includes(b.status) && b.schedule.some((s) => s.date === today)
  );
  const upcoming = bookings.filter((b) =>
    ["APPROVED"].includes(b.status) && b.schedule.some((s) => s.date > today)
  ).slice(0, 6);
  const vbQueue = bookings.filter((b) => (b.virtualBackgrounds || []).some((v) => ["REQUESTED", "IN_PROGRESS", "REVISION"].includes(v.status)));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Pemesanan Baru" value={byStatus("PENDING_PAYMENT").length} icon="bell" color="amber" sub="menunggu pembayaran" />
        <StatCard label="Menunggu Verifikasi" value={bookings.filter((b) => b.payments.some((p) => p.status === "PENDING_VERIFICATION")).length} icon="money" color="red" sub="bukti transfer masuk" />
        <StatCard label="Disetujui" value={byStatus("APPROVED").length} icon="check" color="blue" sub="siap / perlu meeting" />
        <StatCard label="Jadwal Hari Ini" value={todayMeetings.length} icon="video" color="violet" sub={formatDate(today)} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardTitle action={<Link href="/operator/meeting"><Button size="sm" variant="outline">Kelola</Button></Link>}>Jadwal Meeting Hari Ini</CardTitle>
          {todayMeetings.length === 0 ? <EmptyState title="Tidak ada jadwal hari ini" icon="calendar" /> : (
            <div className="divide-y divide-slate-100">
              {todayMeetings.map((b) => {
                const s = b.schedule.find((x) => x.date === today);
                return (
                  <Link key={b.id} href={`/operator/pesanan/${b.id}`} className="py-3 flex items-center gap-3 hover:bg-slate-50 rounded-lg px-1">
                    <span className="text-xs font-bold text-brand-700 w-24 shrink-0">{minutesToHHmm(s.startMinutes)}-{minutesToHHmm(s.endMinutes)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-700 truncate">{b.eventName}</p>
                      <p className="text-xs text-slate-400">{b.user?.name} • {b.participants} peserta</p>
                    </div>
                    <Badge color={b.meeting?.joinUrl ? "green" : "amber"}>{b.meeting?.joinUrl ? "Link siap" : "Perlu setup"}</Badge>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle action={<Link href="/operator/pesanan"><Button size="sm" variant="outline">Semua</Button></Link>}>Jadwal Mendatang</CardTitle>
          {upcoming.length === 0 ? <EmptyState title="Belum ada jadwal mendatang" icon="calendar" /> : (
            <div className="divide-y divide-slate-100">
              {upcoming.map((b) => (
                <Link key={b.id} href={`/operator/pesanan/${b.id}`} className="py-3 flex items-center gap-3 hover:bg-slate-50 px-1 rounded-lg">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{b.eventName}</p>
                    <p className="text-xs text-slate-400">{b.schedule[0] ? formatDate(b.schedule[0].date) + " • " + minutesToHHmm(b.schedule[0].startMinutes) : ""}</p>
                  </div>
                  {b.rescheduleStatus === "PENDING" && <Badge color="amber">Ganti jadwal?</Badge>}
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle action={<Link href="/operator/verifikasi"><Button size="sm" variant="outline">Verifikasi</Button></Link>}>Perlu Verifikasi Pembayaran</CardTitle>
          {bookings.filter((b) => b.payments.some((p) => p.status === "PENDING_VERIFICATION")).length === 0 ? (
            <EmptyState title="Tidak ada antrian verifikasi" icon="money" />
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.filter((b) => b.payments.some((p) => p.status === "PENDING_VERIFICATION")).map((b) => (
                <Link key={b.id} href={`/operator/pesanan/${b.id}`} className="py-3 flex items-center gap-3 hover:bg-slate-50 px-1 rounded-lg">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{b.eventName}</p>
                    <p className="text-xs text-slate-400 font-mono">{b.bookingNumber}</p>
                  </div>
                  <span className="text-sm font-bold text-brand-700">{formatRupiah(b.total)}</span>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardTitle action={<Link href="/operator/virtual-background"><Button size="sm" variant="outline">Buka</Button></Link>}>Pekerjaan Virtual Background</CardTitle>
          {vbQueue.length === 0 ? <EmptyState title="Tidak ada pekerjaan VB" icon="image" /> : (
            <div className="divide-y divide-slate-100">
              {vbQueue.slice(0, 6).map((b) => (
                <Link key={b.id} href={`/operator/virtual-background`} className="py-3 flex items-center gap-3 hover:bg-slate-50 px-1 rounded-lg">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{b.user?.name} — {b.eventName}</p>
                  </div>
                  {(b.virtualBackgrounds || []).filter((v) => ["REQUESTED", "IN_PROGRESS", "REVISION"].includes(v.status)).map((v) => (
                    <Badge key={v.id} color={v.status === "REVISION" ? "violet" : "amber"}>{v.status === "REVISION" ? "Revisi" : "Baru"}</Badge>
                  ))}
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
