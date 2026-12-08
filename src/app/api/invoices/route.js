import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authed, api, ok } from "@/lib/api";

/** GET /api/invoices — daftar invoice (role-scoped). */
export const GET = api(async (req) => {
  const user = await authed();
  const where = user.role === "CONSUMER" ? { booking: { userId: user.id } } : {};
  const invoices = await db.invoice.findMany({
    where,
    include: { booking: { include: { user: { select: { name: true, email: true } }, schedule: true, addons: true } } },
    orderBy: { issuedAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ ok: true, invoices });
});
