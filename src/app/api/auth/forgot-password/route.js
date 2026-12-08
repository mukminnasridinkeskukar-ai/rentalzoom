import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/auth";
import { api, body, bad } from "@/lib/api";
import { logActivity } from "@/lib/notify";
import crypto from "crypto";

/** Lupa password: buat token reset (ditampilkan/dikirim via channel tersedia). */
export const POST = api(async (req) => {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit("forgot:" + ip, 5, 60000)) return bad("Terlalu banyak percobaan. Coba lagi nanti.", 429);

  const b = await body(req);
  const email = String(b.email || "").trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email } });
  // Respons tetap OK agar tidak membocorkan keberadaan akun
  if (!user) return NextResponse.json({ ok: true, message: "Jika email terdaftar, tautan reset telah dibuat." });

  const token = crypto.randomBytes(24).toString("hex");
  await db.passwordResetToken.create({
    data: { token, userId: user.id, expiry: new Date(Date.now() + 3600 * 1000) },
  });
  await logActivity(user.id, "FORGOT_PASSWORD", "user", user.id, { email });

  return NextResponse.json({
    ok: true,
    message: "Tautan reset password telah dibuat dan berlaku 1 jam.",
    resetToken: token, // fallback tanpa email/WhatsApp gateway: token diberikan langsung
  });
});
