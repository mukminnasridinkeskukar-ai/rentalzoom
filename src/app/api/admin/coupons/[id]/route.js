import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const PATCH = api(async (req, { params }) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const data = {};
  if (b.value !== undefined) data.value = Number(b.value);
  if (b.minAmount !== undefined) data.minAmount = Number(b.minAmount);
  if (b.maxDiscount !== undefined) data.maxDiscount = b.maxDiscount ? Number(b.maxDiscount) : null;
  if (b.validFrom !== undefined) data.validFrom = b.validFrom ? new Date(b.validFrom) : null;
  if (b.validUntil !== undefined) data.validUntil = b.validUntil ? new Date(b.validUntil) : null;
  if (b.usageLimit !== undefined) data.usageLimit = b.usageLimit ? Number(b.usageLimit) : null;
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.description !== undefined) data.description = b.description;
  const coupon = await db.coupon.update({ where: { id: params.id }, data });
  await logActivity(admin.id, "UPDATE_COUPON", "coupon", coupon.id);
  return ok({ coupon, message: "Kupon diperbarui." });
});

export const DELETE = api(async (req, { params }) => {
  const admin = await authed("SUPERADMIN");
  await db.coupon.delete({ where: { id: params.id } });
  await logActivity(admin.id, "DELETE_COUPON", "coupon", params.id);
  return ok({ message: "Kupon dihapus." });
});
