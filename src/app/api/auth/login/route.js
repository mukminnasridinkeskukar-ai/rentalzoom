import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { comparePassword, signToken, setSessionCookie, rateLimit } from "@/lib/auth";
import { api, body, bad } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const POST = api(async (req) => {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit("login:" + ip, 12, 60000)) return bad("Terlalu banyak percobaan login. Coba lagi nanti.", 429);

  const b = await body(req);
  const email = String(b.email || "").trim().toLowerCase();
  const password = String(b.password || "");
  if (!email || !password) return bad("Email dan password wajib diisi");

  const user = await db.user.findUnique({ where: { email } });
  if (!user) return bad("Email atau password salah");
  const okPw = await comparePassword(password, user.passwordHash);
  if (!okPw) return bad("Email atau password salah");
  if (user.status !== "ACTIVE") return bad("Akun Anda dinonaktifkan. Hubungi admin.");

  const token = await signToken({ sub: user.id, role: user.role, name: user.name });
  await setSessionCookie(token);
  await logActivity(user.id, "LOGIN", "user", user.id, { email });

  const redirect = user.role === "SUPERADMIN" ? "/admin" : user.role === "OPERATOR" ? "/operator" : "/app";
  return NextResponse.json({ ok: true, user: { id: user.id, name: user.name, role: user.role }, redirect });
});
