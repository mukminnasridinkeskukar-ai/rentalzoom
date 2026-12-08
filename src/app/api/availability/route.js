import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { hhmmToMinutes, minutesToHHmm } from "@/lib/constants";

/**
 * GET /api/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Mengembalikan slot terpakai (warna kalender), jadwal khusus, dan aturan.
 * Konsumen melihat ketersediaan + pesanan miliknya; staff melihat semua.
 */
export const GET = api(async (req) => {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || new Date().toISOString().slice(0, 10);
  const to = searchParams.get("to") || from;
  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  const isStaff = user && (user.role === "SUPERADMIN" || user.role === "OPERATOR");

  const bookings = await db.booking.findMany({
    where: {
      status: { in: ["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED", "ONGOING", "COMPLETED"] },
      schedule: { some: { date: { gte: from, lte: to } } },
    },
    include: {
      schedule: { where: { date: { gte: from, lte: to } } },
      user: { select: { name: true, email: true } },
    },
  });

  const events = [];
  for (const b of bookings) {
    if (!isStaff && b.userId !== user?.id) {
      // konsumen lain hanya melihat slot terisi sebagai "terpakai", tanpa detail
      for (const s of b.schedule) {
        events.push({
          date: s.date, startMinutes: s.startMinutes, endMinutes: s.endMinutes,
          status: "TAKEN", bookingNumber: null, eventName: "Terisi", mine: false,
        });
      }
      continue;
    }
    for (const s of b.schedule) {
      events.push({
        date: s.date, startMinutes: s.startMinutes, endMinutes: s.endMinutes,
        status: b.status, bookingNumber: b.bookingNumber, eventName: b.eventName,
        mine: user ? b.userId === user.id : false,
        customer: isStaff ? b.user?.name : undefined,
      });
    }
  }

  const blocks = await db.maintenanceSchedule.findMany({ where: { date: { gte: from, lte: to } } });
  const rules = await db.availabilityRule.findMany({ orderBy: { dayOfWeek: "asc" } });
  const settings = await getSettings();

  return NextResponse.json({
    ok: true,
    events,
    blocks,
    rules: rules.map((r) => ({ ...r, openMinutes: hhmmToMinutes(r.openTime), closeMinutes: hhmmToMinutes(r.closeTime), breakStartMinutes: r.breakStart ? hhmmToMinutes(r.breakStart) : null, breakEndMinutes: r.breakEnd ? hhmmToMinutes(r.breakEnd) : null })),
    settings: {
      operationalHours: settings.operationalHours,
      operationalDays: settings.operationalDays,
      bufferMinutes: settings.bufferMinutes,
      minDurationHours: settings.minDurationHours,
      maxDurationHours: settings.maxDurationHours,
      dailyBookingLimit: settings.dailyBookingLimit,
      minBookingAheadHours: settings.minBookingAheadHours,
    },
  });
});
