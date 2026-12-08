import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/** GET: aturan ketersediaan per hari. */
export const GET = api(async () => {
  await authed(["OPERATOR", "SUPERADMIN"]);
  const rules = await db.availabilityRule.findMany({ orderBy: { dayOfWeek: "asc" } });
  return NextResponse.json({ ok: true, rules });
});

/** PUT: simpan aturan ketersediaan (array 7 hari). */
export const PUT = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const rules = b.rules || [];
  for (const r of rules) {
    if (typeof r.dayOfWeek !== "number" || r.dayOfWeek < 0 || r.dayOfWeek > 6) return bad("dayOfWeek harus 0-6");
    await db.availabilityRule.upsert({
      where: { dayOfWeek: r.dayOfWeek },
      create: {
        dayOfWeek: r.dayOfWeek,
        isOpen: !!r.isOpen,
        openTime: r.openTime || "08:00",
        closeTime: r.closeTime || "21:00",
        breakStart: r.breakStart || null,
        breakEnd: r.breakEnd || null,
      },
      update: {
        isOpen: !!r.isOpen,
        openTime: r.openTime || "08:00",
        closeTime: r.closeTime || "21:00",
        breakStart: r.breakStart || null,
        breakEnd: r.breakEnd || null,
      },
    });
  }
  await logActivity(admin.id, "UPDATE_AVAILABILITY_RULES", "system", null);
  return ok({ message: "Aturan jadwal operasional disimpan." });
});
