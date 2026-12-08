import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/**
 * GET /api/admin/backup — ekspor seluruh data penting sebagai JSON (backup database).
 * Password hash TIDAK disertakan.
 */
export const GET = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const { searchParams } = new URL(req.url);
  const download = searchParams.get("download");

  const [
    users, packages, addons, bookings, bookingAddons, schedules, meetings,
    payments, bankAccounts, invoices, virtualBackgrounds, assignments,
    notifications, settings, activityLogs, refunds, coupons, availabilityRules,
    maintenance, statusLogs,
  ] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true, email: true, whatsapp: true, role: true, status: true, createdAt: true } }),
    db.zoomPackage.findMany(), db.addonService.findMany(),
    db.booking.findMany(), db.bookingAddon.findMany(), db.bookingSchedule.findMany(),
    db.zoomMeeting.findMany(), db.payment.findMany(), db.bankAccount.findMany(),
    db.invoice.findMany(), db.virtualBackground.findMany(), db.operatorAssignment.findMany(),
    db.notification.findMany(), db.systemSetting.findMany(), db.activityLog.findMany(),
    db.refund.findMany(), db.coupon.findMany(), db.availabilityRule.findMany(),
    db.maintenanceSchedule.findMany(), db.bookingStatusLog.findMany(),
  ]);

  const payload = {
    app: "Zoom Rental Platform",
    exportedAt: new Date().toISOString(),
    exportedBy: admin.email,
    tables: {
      users, zoomPackages: packages, addonServices: addons, bookings, bookingAddons,
      bookingSchedules: schedules, zoomMeetings: meetings, payments, bankAccounts,
      invoices, virtualBackgrounds, operatorAssignments: assignments, notifications,
      systemSettings: settings, activityLogs, refunds, coupons, availabilityRules,
      maintenanceSchedules: maintenance, bookingStatusLogs: statusLogs,
    },
  };
  await logActivity(admin.id, "BACKUP_DATABASE", "system", null);

  if (download) {
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="backup-zoom-rental-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }
  return NextResponse.json({ ok: true, counts: Object.fromEntries(Object.entries(payload.tables).map(([k, v]) => [k, v.length])) });
});
