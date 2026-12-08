import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authed, api, ok } from "@/lib/api";

/** GET /api/admin/stats — data dashboard superadmin + grafik. */
export const GET = api(async () => {
  await authed("SUPERADMIN");
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [totalUsers, totalConsumers, totalOperators, totalBookings, bookingsToday, bookingsMonth,
    pendingApproval, approved, completed, cancelled, rejected] = await Promise.all([
    db.user.count({ where: { status: "ACTIVE" } }),
    db.user.count({ where: { role: "CONSUMER", status: "ACTIVE" } }),
    db.user.count({ where: { role: "OPERATOR", status: "ACTIVE" } }),
    db.booking.count(),
    db.booking.count({ where: { createdAt: { gte: startToday } } }),
    db.booking.count({ where: { createdAt: { gte: startMonth } } }),
    db.booking.count({ where: { status: { in: ["PENDING_PAYMENT", "PENDING_APPROVAL"] } } }),
    db.booking.count({ where: { status: { in: ["APPROVED", "ONGOING"] } } }),
    db.booking.count({ where: { status: "COMPLETED" } }),
    db.booking.count({ where: { status: "CANCELLED" } }),
    db.booking.count({ where: { status: "REJECTED" } }),
  ]);

  const revenueAgg = await db.payment.aggregate({ where: { status: "SUCCESS" }, _sum: { amount: true } });
  const revenueTodayAgg = await db.payment.aggregate({ where: { status: "SUCCESS", paidAt: { gte: startToday } }, _sum: { amount: true } });
  const revenueMonthAgg = await db.payment.aggregate({ where: { status: "SUCCESS", paidAt: { gte: startMonth } }, _sum: { amount: true } });
  const discountAgg = await db.booking.aggregate({ where: { status: { notIn: ["EXPIRED", "REJECTED"] } }, _sum: { discount: true } });
  const refundAgg = await db.refund.aggregate({ where: { status: "PROCESSED" }, _sum: { amount: true } });

  // Grafik: transaksi 30 hari terakhir
  const successPayments = await db.payment.findMany({
    where: { status: "SUCCESS", paidAt: { gte: new Date(now.getTime() - 30 * 86400000) } },
    select: { amount: true, paidAt: true },
  });
  const dailyMap = {};
  for (const p of successPayments) {
    const d = p.paidAt.toISOString().slice(0, 10);
    dailyMap[d] = (dailyMap[d] || 0) + p.amount;
  }
  const revenueChart = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
    revenueChart.push({ date: d, total: dailyMap[d] || 0 });
  }

  // Grafik: pertumbuhan konsumen 12 bulan
  const consumers = await db.user.findMany({ where: { role: "CONSUMER" }, select: { createdAt: true } });
  const monthMap = {};
  for (const u of consumers) {
    const k = u.createdAt.toISOString().slice(0, 7);
    monthMap[k] = (monthMap[k] || 0) + 1;
  }
  const growthChart = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const k = d.toISOString().slice(0, 7);
    growthChart.push({ month: k, total: monthMap[k] || 0 });
  }

  // Grafik: pemesanan per paket
  const pkgBookings = await db.booking.groupBy({ by: ["packageName"], _count: true, _sum: { total: true } });
  const packageChart = pkgBookings.map((p) => ({ name: p.packageName, count: p._count, revenue: p._sum.total || 0 }));

  // Grafik: penggunaan Zoom per bulan (jadwal meeting)
  const schedules = await db.bookingSchedule.findMany({ include: { booking: { select: { status: true } } } });
  const usageMap = {};
  for (const s of schedules) {
    if (!["APPROVED", "ONGOING", "COMPLETED"].includes(s.booking.status)) continue;
    const k = s.date.slice(0, 7);
    usageMap[k] = (usageMap[k] || 0) + 1;
  }
  const usageChart = Object.entries(usageMap).sort().slice(-12).map(([month, total]) => ({ month, total }));

  // Statistik pekerjaan operator
  const operators = await db.user.findMany({
    where: { role: "OPERATOR" },
    include: {
      operatorProfile: true,
      assignments: { select: { id: true, status: true, taskType: true } },
    },
  });
  const operatorStats = operators.map((o) => ({
    id: o.id,
    name: o.name,
    totalTasks: o.assignments.length,
    doneTasks: o.assignments.filter((a) => a.status === "DONE").length,
    vbTasks: o.assignments.filter((a) => a.taskType === "VIRTUAL_BACKGROUND").length,
    completedTasks: o.operatorProfile?.completedTasks || 0,
    isActive: o.status === "ACTIVE",
  }));

  const upcoming = await db.booking.findMany({
    where: { status: { in: ["APPROVED", "ONGOING"] }, schedule: { some: { date: { gte: now.toISOString().slice(0, 10) } } } },
    include: { schedule: true, user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  return NextResponse.json({
    ok: true,
    stats: {
      totalUsers, totalConsumers, totalOperators, totalBookings, bookingsToday, bookingsMonth,
      pendingApproval, approved, completed, cancelled, rejected,
      totalRevenue: revenueAgg._sum.amount || 0,
      revenueToday: revenueTodayAgg._sum.amount || 0,
      revenueMonth: revenueMonthAgg._sum.amount || 0,
      totalDiscount: discountAgg._sum.discount || 0,
      totalRefund: refundAgg._sum.amount || 0,
      netRevenue: (revenueAgg._sum.amount || 0) - (refundAgg._sum.amount || 0),
    },
    charts: { revenueChart, growthChart, packageChart, usageChart, operatorStats },
    upcoming,
  });
});
