import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/** GET: layanan tambahan aktif (publik) / semua (staff). */
export const GET = api(async () => {
  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  const isStaff = user && (user.role === "SUPERADMIN" || user.role === "OPERATOR");
  const addons = await db.addonService.findMany({
    where: isStaff ? {} : { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ ok: true, addons });
});

/** POST: tambah layanan tambahan (superadmin). */
export const POST = api(async (req) => {
  const user = await authed("SUPERADMIN");
  const b = await body(req);
  const code = String(b.code || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  const name = String(b.name || "").trim();
  if (!code || !name) return bad("Kode dan nama layanan wajib diisi");
  const exists = await db.addonService.findUnique({ where: { code } });
  if (exists) return bad("Kode layanan sudah digunakan");
  const addon = await db.addonService.create({
    data: { code, name, description: b.description || null, price: Math.max(0, Number(b.price) || 0), isActive: b.isActive !== false, sortOrder: Number(b.sortOrder) || 0 },
  });
  await logActivity(user.id, "CREATE_ADDON", "addon", addon.id, { name });
  return ok({ addon });
});
