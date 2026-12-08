import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, ok } from "@/lib/api";

/** GET /api/users?role=CONSUMER — daftar pengguna (staff). */
export const GET = api(async (req) => {
  await authed(["OPERATOR", "SUPERADMIN"]);
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role") || "";
  const q = (searchParams.get("q") || "").trim();
  const where = {};
  if (role) where.role = role;
  if (q) where.OR = [{ name: { contains: q } }, { email: { contains: q } }];
  const users = await db.user.findMany({
    where,
    select: {
      id: true, name: true, email: true, whatsapp: true, role: true, status: true,
      createdAt: true, customerProfile: true, operatorProfile: true,
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  return NextResponse.json({ ok: true, users });
});
