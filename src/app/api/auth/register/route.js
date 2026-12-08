import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, signToken, setSessionCookie, rateLimit } from "@/lib/auth";
import { api, body, bad } from "@/lib/api";
import { notify, logActivity } from "@/lib/notify";

export const POST = api(async (req) => {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit("reg:" + ip, 10, 60000)) return bad("Terlalu banyak percobaan. Coba lagi nanti.", 429);

  const b = await body(req);
  const name = String(b.name || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const whatsapp = String(b.whatsapp || "").trim();
  const password = String(b.password || "");
  const confirm = String(b.confirmPassword || "");

  if (!name || name.length < 3) return bad("Nama lengkap minimal 3 karakter");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad("Format email tidak valid");
  if (!/^[0-9+]{9,16}$/.test(whatsapp.replace(/[^0-9+]/g, ""))) return bad("Nomor WhatsApp tidak valid");
  if (password.length < 6) return bad("Password minimal 6 karakter");
  if (password !== confirm) return bad("Konfirmasi password tidak cocok");

  const exists = await db.user.findUnique({ where: { email } });
  if (exists) return bad("Email sudah terdaftar, silakan login");

  const user = await db.user.create({
    data: {
      name, email, whatsapp,
      passwordHash: await hashPassword(password),
      role: "CONSUMER",
      customerProfile: { create: { organization: b.organization || null } },
    },
  });

  const token = await signToken({ sub: user.id, role: user.role, name: user.name });
  await setSessionCookie(token);

  await notify(
    user.id,
    "Registrasi Berhasil",
    `Selamat datang di Zoom Rental Platform, ${name}! Akun Anda berhasil dibuat. Silakan buat pemesanan pertama Anda.`,
    "SUCCESS",
    "/app/pesan"
  );
  await logActivity(user.id, "REGISTRASI", "user", user.id, { email });

  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
