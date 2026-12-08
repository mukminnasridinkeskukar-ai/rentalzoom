import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { notify } from "@/lib/notify";

/** GET: notifikasi user aktif + jumlah belum dibaca. */
export const GET = api(async () => {
  const user = await authed();
  const items = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const unread = await db.notification.count({ where: { userId: user.id, isRead: false } });
  return NextResponse.json({ ok: true, items, unread });
});

/** PATCH: tandai dibaca (satu atau semua). */
export const PATCH = api(async (req) => {
  const user = await authed();
  const b = await body(req);
  if (b.all) {
    await db.notification.updateMany({ where: { userId: user.id, isRead: false }, data: { isRead: true } });
    return ok({ message: "Semua notifikasi ditandai dibaca." });
  }
  if (!b.id) return bad("ID notifikasi wajib diisi");
  await db.notification.updateMany({ where: { id: b.id, userId: user.id }, data: { isRead: true } });
  return ok({ message: "Notifikasi ditandai dibaca." });
});

/** POST: broadcast notifikasi (admin). */
export const POST = api(async (req) => {
  const user = await authed("SUPERADMIN");
  const b = await body(req);
  const title = String(b.title || "").trim();
  const message = String(b.message || "").trim();
  if (!title || !message) return bad("Judul dan isi notifikasi wajib diisi");
  const target = b.targetRole || "ALL"; // ALL | CONSUMER | OPERATOR
  const where = target === "ALL" ? { status: "ACTIVE" } : { status: "ACTIVE", role: target };
  const users = await db.user.findMany({ where, select: { id: true } });
  await db.notification.createMany({
    data: users.map((u) => ({ userId: u.id, title, message, type: b.type || "INFO" })),
  });
  return ok({ message: `Notifikasi terkirim ke ${users.length} pengguna.` });
});
