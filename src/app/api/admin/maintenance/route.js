import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const GET = api(async () => {
  await authed(["OPERATOR", "SUPERADMIN"]);
  const items = await db.maintenanceSchedule.findMany({ orderBy: { date: "asc" } });
  return NextResponse.json({ ok: true, items });
});

export const POST = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date || "")) return bad("Tanggal tidak valid");
  const item = await db.maintenanceSchedule.create({
    data: {
      date: b.date,
      startMinutes: Number(b.startMinutes) || 0,
      endMinutes: Number(b.endMinutes) || 1439,
      type: ["HOLIDAY", "MAINTENANCE", "SPECIAL"].includes(b.type) ? b.type : "MAINTENANCE",
      note: b.note || null,
    },
  });
  await logActivity(admin.id, "CREATE_SPECIAL_SCHEDULE", "maintenance", item.id, { date: b.date, type: item.type });
  return ok({ item });
});
