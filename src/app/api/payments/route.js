import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authed, api, ok } from "@/lib/api";
import { getSettings } from "@/lib/settings";

/** GET /api/payments — daftar tagihan/pembayaran (role-scoped). */
export const GET = api(async (req) => {
  const user = await authed();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";

  const where = {};
  if (user.role === "CONSUMER") {
    where.booking = { userId: user.id };
  }
  if (status) where.status = status;

  const payments = await db.payment.findMany({
    where,
    include: {
      booking: { include: { user: { select: { id: true, name: true, email: true } }, schedule: true, invoice: true } },
      bankAccount: true,
      verifiedBy: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const settings = await getSettings();
  return NextResponse.json({ ok: true, payments, paymentInstructions: settings.paymentInstructions });
});
