import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { api, body, bad } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const POST = api(async (req) => {
  const b = await body(req);
  const token = String(b.token || "");
  const password = String(b.password || "");
  const confirm = String(b.confirmPassword || "");
  if (!token) return bad("Token reset tidak ditemukan");
  if (password.length < 6) return bad("Password minimal 6 karakter");
  if (password !== confirm) return bad("Konfirmasi password tidak cocok");

  const rec = await db.passwordResetToken.findUnique({ where: { token }, include: { user: true } });
  if (!rec || rec.used || new Date(rec.expiry) < new Date()) return bad("Token tidak valid atau kedaluwarsa");

  await db.$transaction([
    db.user.update({ where: { id: rec.userId }, data: { passwordHash: await hashPassword(password) } }),
    db.passwordResetToken.update({ where: { id: rec.id }, data: { used: true } }),
  ]);
  await logActivity(rec.userId, "RESET_PASSWORD", "user", rec.userId);

  return NextResponse.json({ ok: true, message: "Password berhasil diubah. Silakan login." });
});
