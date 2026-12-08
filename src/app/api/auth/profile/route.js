import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad } from "@/lib/api";
import { hashPassword, comparePassword } from "@/lib/auth";
import { logActivity } from "@/lib/notify";

/** Perbarui profil (nama, whatsapp, organisasi, ganti password). */
export const PATCH = api(async (req) => {
  const user = await authed();
  const b = await body(req);
  const data = {};
  if (b.name) {
    if (String(b.name).trim().length < 3) return bad("Nama minimal 3 karakter");
    data.name = String(b.name).trim();
  }
  if (b.whatsapp !== undefined) data.whatsapp = String(b.whatsapp).trim() || null;

  if (b.newPassword) {
    const cur = await db.user.findUnique({ where: { id: user.id } });
    const okPw = await comparePassword(String(b.currentPassword || ""), cur.passwordHash);
    if (!okPw) return bad("Password saat ini salah");
    if (String(b.newPassword).length < 6) return bad("Password baru minimal 6 karakter");
    data.passwordHash = await hashPassword(String(b.newPassword));
  }

  await db.user.update({ where: { id: user.id }, data });

  if (user.role === "CONSUMER" && b.organization !== undefined) {
    await db.customerProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, organization: b.organization || null },
      update: { organization: b.organization || null },
    });
  }
  if (user.role === "OPERATOR" && (b.skills !== undefined || b.workSchedule !== undefined)) {
    await db.operatorProfile.update({
      where: { userId: user.id },
      data: { skills: b.skills ?? undefined, workSchedule: b.workSchedule ?? undefined },
    });
  }

  await logActivity(user.id, "UPDATE_PROFILE", "user", user.id);
  return NextResponse.json({ ok: true });
});
