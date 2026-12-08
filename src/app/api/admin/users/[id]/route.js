import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { hashPassword, publicUser } from "@/lib/auth";
import { logActivity, notify } from "@/lib/notify";
import crypto from "crypto";

export const GET = api(async (req, { params }) => {
  await authed("SUPERADMIN");
  const user = await db.user.findUnique({
    where: { id: params.id },
    include: {
      customerProfile: true, operatorProfile: true,
      bookings: { take: 20, orderBy: { createdAt: "desc" }, include: { schedule: true } },
      activityLogs: { take: 30, orderBy: { createdAt: "desc" } },
      _count: { select: { bookings: true } },
    },
  });
  if (!user) return bad("Pengguna tidak ditemukan", 404);
  const { passwordHash, ...safe } = user;
  return NextResponse.json({ ok: true, user: safe });
});

export const PATCH = api(async (req, { params }) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const target = await db.user.findUnique({ where: { id: params.id } });
  if (!target) return bad("Pengguna tidak ditemukan", 404);

  const data = {};
  if (b.name) data.name = String(b.name).trim();
  if (b.whatsapp !== undefined) data.whatsapp = b.whatsapp || null;
  if (b.role && ["CONSUMER", "OPERATOR", "SUPERADMIN"].includes(b.role)) data.role = b.role;
  if (b.status && ["ACTIVE", "INACTIVE"].includes(b.status)) {
    if (target.role === "SUPERADMIN" && b.status === "INACTIVE") return bad("Tidak dapat menonaktifkan akun superadmin");
    data.status = b.status;
  }
  let resetInfo = null;
  if (b.resetPassword) {
    const newPw = crypto.randomBytes(4).toString("hex").toUpperCase();
    data.passwordHash = await hashPassword(newPw);
    resetInfo = newPw;
  }
  await db.user.update({ where: { id: target.id }, data });
  if (resetInfo) {
    await notify(target.id, "Password Direset", "Password akun Anda telah direset oleh superadmin.", "WARNING");
  }
  if (target.role === "OPERATOR" && (b.skills !== undefined || b.workSchedule !== undefined || b.isActiveOperator !== undefined)) {
    await db.operatorProfile.upsert({
      where: { userId: target.id },
      create: { userId: target.id, skills: b.skills || null, workSchedule: b.workSchedule || null, isActive: b.isActiveOperator !== false },
      update: { skills: b.skills ?? undefined, workSchedule: b.workSchedule ?? undefined, isActive: b.isActiveOperator ?? undefined },
    });
  }
  await logActivity(admin.id, b.resetPassword ? "RESET_USER_PASSWORD" : "UPDATE_USER", "user", target.id, { email: target.email });
  return ok({ user: await db.user.findUnique({ where: { id: target.id }, select: { id: true, name: true, email: true, role: true, status: true } }), newPassword: resetInfo });
});

export const DELETE = api(async (req, { params }) => {
  const admin = await authed("SUPERADMIN");
  const target = await db.user.findUnique({ where: { id: params.id }, include: { _count: { select: { bookings: true } } } });
  if (!target) return bad("Pengguna tidak ditemukan", 404);
  if (target.role === "SUPERADMIN") return bad("Akun superadmin tidak dapat dihapus");
  if (admin.id === target.id) return bad("Tidak dapat menghapus akun sendiri");
  if (target._count.bookings > 0) {
    await db.user.update({ where: { id: target.id }, data: { status: "INACTIVE" } });
    await logActivity(admin.id, "DEACTIVATE_USER", "user", target.id, { email: target.email });
    return ok({ message: "Pengguna memiliki riwayat pesanan, akun dinonaktifkan." });
  }
  await db.user.delete({ where: { id: target.id } });
  await logActivity(admin.id, "DELETE_USER", "user", target.id, { email: target.email });
  return ok({ message: "Pengguna dihapus permanen." });
});
