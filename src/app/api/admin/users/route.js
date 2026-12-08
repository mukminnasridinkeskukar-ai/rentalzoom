import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { logActivity, notify } from "@/lib/notify";

export const GET = api(async (req) => {
  await authed("SUPERADMIN");
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role") || "";
  const q = (searchParams.get("q") || "").trim();
  const where = {};
  if (role) where.role = role;
  if (q) where.OR = [{ name: { contains: q } }, { email: { contains: q } }];
  const users = await db.user.findMany({
    where,
    select: {
      id: true, name: true, email: true, whatsapp: true, role: true, status: true, createdAt: true,
      customerProfile: true, operatorProfile: true,
      _count: { select: { bookings: true, notifications: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  return NextResponse.json({ ok: true, users });
});

export const POST = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const name = String(b.name || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const password = String(b.password || "");
  const role = ["CONSUMER", "OPERATOR", "SUPERADMIN"].includes(b.role) ? b.role : "CONSUMER";
  if (!name || !email) return bad("Nama dan email wajib diisi");
  if (password.length < 6) return bad("Password minimal 6 karakter");
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return bad("Email sudah terdaftar");

  const user = await db.user.create({
    data: {
      name, email, whatsapp: b.whatsapp || null,
      passwordHash: await hashPassword(password),
      role,
      ...(role === "OPERATOR" ? { operatorProfile: { create: { skills: b.skills || null, workSchedule: b.workSchedule || null } } } : {}),
      ...(role === "CONSUMER" ? { customerProfile: { create: {} } } : {}),
    },
  });
  await notify(user.id, "Akun Dibuat", "Akun Anda telah dibuat oleh superadmin. Silakan login dengan password yang diberikan.", "INFO");
  await logActivity(admin.id, "CREATE_USER", "user", user.id, { email, role });
  return ok({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
