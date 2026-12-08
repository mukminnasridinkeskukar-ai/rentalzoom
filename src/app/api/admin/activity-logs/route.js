import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, ok } from "@/lib/api";

/** GET: activity log terbaru (admin). */
export const GET = api(async (req) => {
  await authed("SUPERADMIN");
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const where = q
    ? {
        OR: [
          { action: { contains: q } },
          { entity: { contains: q } },
          { user: { is: { name: { contains: q } } } },
        ],
      }
    : {};
  const logs = await db.activityLog.findMany({
    where,
    include: { user: { select: { name: true, email: true, role: true } } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  return NextResponse.json({ ok: true, logs });
});
