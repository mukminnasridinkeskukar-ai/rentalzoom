import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const GET = api(async () => {
  await authed("SUPERADMIN");
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ ok: true, coupons });
});

export const POST = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const code = String(b.code || "").trim().toUpperCase();
  if (!code) return bad("Kode kupon wajib diisi");
  const exists = await db.coupon.findUnique({ where: { code } });
  if (exists) return bad("Kode kupon sudah ada");
  if (!["PERCENT", "FIXED"].includes(b.type)) return bad("Tipe kupon tidak valid");
  const coupon = await db.coupon.create({
    data: {
      code,
      type: b.type,
      value: Math.max(1, Number(b.value) || 0),
      minAmount: Math.max(0, Number(b.minAmount) || 0),
      maxDiscount: b.maxDiscount ? Number(b.maxDiscount) : null,
      validFrom: b.validFrom ? new Date(b.validFrom) : null,
      validUntil: b.validUntil ? new Date(b.validUntil) : null,
      usageLimit: b.usageLimit ? Number(b.usageLimit) : null,
      description: b.description || null,
      isActive: b.isActive !== false,
    },
  });
  await logActivity(admin.id, "CREATE_COUPON", "coupon", coupon.id, { code });
  return ok({ coupon });
});
