"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/components/client";
import { Card, CardTitle, StatCard, Badge, LoadingPage, EmptyState, Button } from "@/components/ui";
import { formatDate, minutesToHHmm, formatRupiah } from "@/lib/constants";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend } from "recharts";

const PIE_COLORS = ["#274de7", "#7c3aed", "#f59e0b", "#10b981", "#ef4444", "#64748b", "#0ea5e9"];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { apiGet("/api/admin/stats").then(setData).catch(() => setData({ error: true })); }, []);
  if (!data) return <LoadingPage />;
  if (data.error) return <Card><EmptyState title="Gagal memuat statistik" icon="chart" /></Card>;
  const s = data.stats, c = data.charts;

  const fmtJt = (v) => (v >= 1000000 ? (v / 1000000).toFixed(1) + "jt" : v >= 1000 ? (v / 1000).toFixed(0) + "rb" : v);

  return (
    <div className="space-y-6">
      {/* Statistik utama */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Pengguna" value={s.totalUsers} sub={`${s.totalConsumers} konsumen • ${s.totalOperators} operator`} icon="users" color="blue" />
        <StatCard label="Total Pemesanan" value={s.totalBookings} sub={`${s.bookingsToday} hari ini • ${s.bookingsMonth} bulan ini`} icon="bookings" color="violet" />
        <StatCard label="Total Pendapatan" value={formatRupiah(s.totalRevenue)} sub={`Bersih: ${formatRupiah(s.netRevenue)}`} icon="money" color="green" />
        <StatCard label="Menunggu Verifikasi" value={s.pendingApproval} sub="perlu tindakan operator" icon="clock" color="amber" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <StatCard label="Pendapatan Hari Ini" value={formatRupiah(s.revenueToday)} icon="wallet" color="green" />
        <StatCard label="Pendapatan Bulanan" value={formatRupiah(s.revenueMonth)} icon="wallet" color="blue" />
        <StatCard label="Pesanan Disetujui" value={s.approved} icon="check" color="blue" />
        <StatCard label="Pesanan Selesai" value={s.completed} icon="check" color="green" />
        <StatCard label="Dibatalkan" value={s.cancelled} icon="bookings" color="red" />
        <StatCard label="Total Refund" value={formatRupiah(s.totalRefund)} icon="money" color="amber" />
      </div>

      {/* Grafik */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardTitle subtitle="Pendapatan harian dari pembayaran terverifikasi (30 hari)">Grafik Transaksi</CardTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={c.revenueChart} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#274de7" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#274de7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} tickLine={false} axisLine={false} interval={4} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={fmtJt} tickLine={false} axisLine={false} width={44} />
                <Tooltip formatter={(v) => formatRupiah(v)} labelStyle={{ fontWeight: 700 }} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Area type="monotone" dataKey="total" stroke="#274de7" strokeWidth={2} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardTitle subtitle="Registrasi konsumen baru per bulan (12 bulan)">Pertumbuhan Konsumen</CardTitle>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={c.growthChart} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <XAxis dataKey="month" tick={{ fontSize: 10 }} tickFormatter={(m) => m.slice(2)} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Bar dataKey="total" fill="#7c3aed" radius={[6, 6, 0, 0]} name="Konsumen baru" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardTitle subtitle="Distribusi pemesanan per paket">Penggunaan Paket</CardTitle>
          {c.packageChart.length === 0 ? <EmptyState title="Belum ada data pemesanan" icon="chart" /> : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={c.packageChart} dataKey="count" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {c.packageChart.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v + " pesanan", n]} contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card>
          <CardTitle subtitle="Jumlah meeting Zoom per bulan (disetujui/berlangsung/selesai)">Grafik Penggunaan Zoom</CardTitle>
          {c.usageChart.length === 0 ? <EmptyState title="Belum ada penggunaan" icon="video" /> : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={c.usageChart} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} tickFormatter={(m) => m.slice(2)} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Bar dataKey="total" fill="#274de7" radius={[6, 6, 0, 0]} name="Meeting" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Operator + meeting mendatang */}
      <div className="grid lg:grid-cols-2 gap-5">
        <Card>
          <CardTitle action={<Link href="/admin/hak-akses"><Button size="sm" variant="outline">Kelola Operator</Button></Link>}>Statistik Pekerjaan Operator</CardTitle>
          {c.operatorStats.length === 0 ? <EmptyState title="Belum ada operator" icon="users" /> : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={c.operatorStats} layout="vertical" margin={{ top: 0, right: 10, left: 0, bottom: 0 }}>
                  <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Bar dataKey="doneTasks" fill="#10b981" radius={[0, 6, 6, 0]} name="Tugas selesai" />
                  <Bar dataKey="totalTasks" fill="#274de7" radius={[0, 6, 6, 0]} name="Total tugas" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card>
          <CardTitle action={<Link href="/admin/booking"><Button size="sm" variant="outline">Semua Booking</Button></Link>}>Meeting Mendatang</CardTitle>
          {data.upcoming.length === 0 ? <EmptyState title="Tidak ada meeting mendatang" icon="calendar" /> : (
            <div className="divide-y divide-slate-100">
              {data.upcoming.map((b) => (
                <Link key={b.id} href="/admin/booking" className="py-3 flex items-center gap-3 hover:bg-slate-50 px-1 rounded-lg">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{b.eventName}</p>
                    <p className="text-xs text-slate-400">{b.schedule[0] ? formatDate(b.schedule[0].date) + " • " + minutesToHHmm(b.schedule[0].startMinutes) : "-"} • {b.user?.name}</p>
                  </div>
                  <Badge color={BOOKING_COLOR(b.status)}>{b.status === "ONGOING" ? "Berlangsung" : "Disetujui"}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function BOOKING_COLOR(s) {
  return { APPROVED: "blue", ONGOING: "violet" }[s] || "gray";
}
