import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authed, api } from "@/lib/api";

/**
 * GET /api/admin/reports?type=bookings|financial|operators&from&to&format=json|csv
 * Laporan pemesanan, keuangan, dan operator + ekspor CSV (Excel-compatible).
 */
export const GET = api(async (req) => {
  await authed("SUPERADMIN");
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "bookings";
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const format = searchParams.get("format") || "json";

  const dateFilter = {};
  if (from) dateFilter.gte = new Date(from + "T00:00:00");
  if (to) dateFilter.lte = new Date(to + "T23:59:59");

  const csvEscape = (v) => {
    const s = String(v ?? "");
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const toCsv = (headers, rows) =>
    "\uFEFF" + [headers.map(csvEscape).join(";"), ...rows.map((r) => r.map(csvEscape).join(";"))].join("\n");

  if (type === "bookings") {
    const bookings = await db.booking.findMany({
      where: Object.keys(dateFilter).length ? { createdAt: dateFilter } : {},
      include: { user: { select: { name: true, email: true } }, schedule: true, invoice: true },
      orderBy: { createdAt: "desc" },
      take: 2000,
    });
    if (format === "csv") {
      const rows = bookings.map((b) => [
        b.bookingNumber, b.createdAt.toISOString().slice(0, 10), b.user?.name, b.user?.email,
        b.packageName, b.eventName, b.schedule[0]?.date || "", b.schedule[0] ? `${Math.floor(b.schedule[0].startMinutes / 60)}:${String(b.schedule[0].startMinutes % 60).padStart(2, "0")}` : "",
        b.participants, b.total, b.discount, b.status,
      ]);
      return new NextResponse(toCsv(
        ["No Booking", "Tanggal Pesan", "Konsumen", "Email", "Paket", "Acara", "Tanggal Meeting", "Jam", "Peserta", "Total (IDR)", "Diskon", "Status"],
        rows
      ), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="laporan-pemesanan.csv"` } });
    }
    // agregasi per paket & status
    const byPackage = {}, byStatus = {}, byCustomer = {};
    for (const b of bookings) {
      byPackage[b.packageName] = (byPackage[b.packageName] || 0) + 1;
      byStatus[b.status] = (byStatus[b.status] || 0) + 1;
      byCustomer[b.user?.name || "-"] = (byCustomer[b.user?.name || "-"] || 0) + 1;
    }
    return NextResponse.json({ ok: true, bookings, byPackage, byStatus, byCustomer });
  }

  if (type === "financial") {
    const payments = await db.payment.findMany({
      where: Object.keys(dateFilter).length ? { createdAt: dateFilter } : {},
      include: { booking: { include: { user: { select: { name: true } } } }, bankAccount: true, verifiedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 2000,
    });
    const gross = payments.filter((p) => p.status === "SUCCESS").reduce((a, p) => a + p.amount, 0);
    const refunds = await db.refund.findMany({ where: { status: "PROCESSED" } });
    const refundTotal = refunds.reduce((a, r) => a + r.amount, 0);
    const discounts = await db.booking.aggregate({ where: { status: { in: ["APPROVED", "ONGOING", "COMPLETED"] } }, _sum: { discount: true } });
    const summary = {
      grossRevenue: gross,
      pending: payments.filter((p) => p.status === "PENDING_VERIFICATION").reduce((a, p) => a + p.amount, 0),
      rejected: payments.filter((p) => p.status === "REJECTED").reduce((a, p) => a + p.amount, 0),
      refund: refundTotal,
      discount: discounts._sum.discount || 0,
      netRevenue: gross - refundTotal,
      successCount: payments.filter((p) => p.status === "SUCCESS").length,
      pendingCount: payments.filter((p) => p.status === "PENDING_VERIFICATION").length,
    };
    if (format === "csv") {
      const rows = payments.map((p) => [
        p.paymentNumber, p.booking?.bookingNumber, p.booking?.user?.name, p.amount, p.method, p.status,
        p.bankAccount?.bankName || "", p.reference || "", p.verifiedBy?.name || "", p.createdAt.toISOString().slice(0, 10),
      ]);
      return new NextResponse(toCsv(
        ["No Pembayaran", "No Booking", "Konsumen", "Jumlah (IDR)", "Metode", "Status", "Bank", "Referensi", "Verifikator", "Tanggal"],
        rows
      ), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="laporan-keuangan.csv"` } });
    }
    return NextResponse.json({ ok: true, payments, summary });
  }

  if (type === "operators") {
    const operators = await db.user.findMany({
      where: { role: "OPERATOR" },
      include: {
        operatorProfile: true,
        assignments: { include: { booking: { include: { schedule: true } } } },
      },
    });
    const data = operators.map((o) => {
      const tasks = o.assignments;
      return {
        id: o.id, name: o.name, email: o.email,
        isActive: o.status === "ACTIVE",
        totalTasks: tasks.length,
        doneTasks: tasks.filter((t) => t.status === "DONE").length,
        cancelledTasks: tasks.filter((t) => t.status === "CANCELLED").length,
        meetingsHandled: tasks.filter((t) => ["HOST", "COHOST", "TECHNICAL"].includes(t.taskType)).length,
        vbHandled: tasks.filter((t) => t.taskType === "VIRTUAL_BACKGROUND").length,
        profileCompleted: o.operatorProfile?.completedTasks || 0,
      };
    });
    if (format === "csv") {
      const rows = data.map((d) => [d.name, d.email, d.isActive ? "Aktif" : "Nonaktif", d.totalTasks, d.doneTasks, d.meetingsHandled, d.vbHandled, d.cancelledTasks]);
      return new NextResponse(toCsv(["Operator", "Email", "Status", "Total Tugas", "Selesai", "Meeting Ditangani", "VB Ditangani", "Batal"], rows),
        { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="laporan-operator.csv"` } });
    }
    return NextResponse.json({ ok: true, operators: data });
  }

  return NextResponse.json({ ok: false, error: "Tipe laporan tidak dikenali" }, { status: 400 });
});
