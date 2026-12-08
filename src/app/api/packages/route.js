import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/** GET: daftar paket (publik hanya aktif; admin semua). */
export const GET = api(async (req) => {
  const { getSessionUser } = await import("@/lib/auth");
  const user = await getSessionUser();
  const isAdmin = user && (user.role === "SUPERADMIN" || user.role === "OPERATOR");
  const pkgs = await db.zoomPackage.findMany({
    where: isAdmin ? {} : { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { basePrice: "asc" }],
  });
  return NextResponse.json({ ok: true, packages: pkgs.map((p) => ({ ...p, features: JSON.parse(p.features || "[]"), includedAddons: JSON.parse(p.includedAddons || "[]") })) });
});

/** POST: buat paket baru (superadmin). */
export const POST = api(async (req) => {
  const user = await authed("SUPERADMIN");
  const b = await body(req);
  const name = String(b.name || "").trim();
  if (!name) return bad("Nama paket wajib diisi");
  const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "paket";
  let slug = slugBase;
  let i = 1;
  while (await db.zoomPackage.findUnique({ where: { slug } })) slug = `${slugBase}-${++i}`;

  const pkg = await db.zoomPackage.create({
    data: {
      name,
      slug,
      description: b.description || null,
      basePrice: Math.max(0, Number(b.basePrice) || 0),
      baseDurationHours: Math.max(0.5, Number(b.baseDurationHours) || 1),
      extraHourPrice: Math.max(0, Number(b.extraHourPrice) || 0),
      maxParticipants: Math.max(1, Number(b.maxParticipants) || 100),
      features: JSON.stringify(b.features || []),
      includedAddons: JSON.stringify(b.includedAddons || []),
      imageUrl: b.imageUrl || null,
      badge: b.badge || null,
      isCustom: !!b.isCustom,
      isActive: b.isActive !== false,
      sortOrder: Number(b.sortOrder) || 0,
    },
  });
  await logActivity(user.id, "CREATE_PACKAGE", "package", pkg.id, { name });
  return ok({ package: pkg });
});
