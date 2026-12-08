import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "./db";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-secret-change-me"
);
export const COOKIE_NAME = "zr_token";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

export async function signToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token) {
  const c = cookies();
  c.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: MAX_AGE,
    path: "/",
  });
}

export async function clearSessionCookie() {
  const c = cookies();
  c.set(COOKIE_NAME, "", { httpOnly: true, maxAge: 0, path: "/" });
}

/** Ambil user lengkap dari cookie JWT. */
export async function getSessionUser() {
  const c = cookies();
  const token = c.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sub) return null;
  const user = await db.user.findUnique({
    where: { id: payload.sub },
    include: { customerProfile: true, operatorProfile: true },
  });
  if (!user || user.status !== "ACTIVE") return null;
  return user;
}

export function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    whatsapp: u.whatsapp,
    role: u.role,
    status: u.status,
    avatarUrl: u.avatarUrl,
    createdAt: u.createdAt,
    customerProfile: u.customerProfile,
    operatorProfile: u.operatorProfile,
  };
}

/** Guard untuk API route. role: string | array | null (null = login saja). */
export async function requireUser(roles = null) {
  const user = await getSessionUser();
  if (!user) return { user: null, error: "UNAUTHORIZED" };
  if (roles) {
    const list = Array.isArray(roles) ? roles : [roles];
    if (!list.includes(user.role)) return { user, error: "FORBIDDEN" };
  }
  return { user, error: null };
}

// ---- Rate limiter sederhana in-memory ----
const buckets = new Map();
export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const rec = buckets.get(key) || { count: 0, reset: now + windowMs };
  if (now > rec.reset) {
    rec.count = 0;
    rec.reset = now + windowMs;
  }
  rec.count += 1;
  buckets.set(key, rec);
  return rec.count <= limit;
}

// ---- Password hashing ----
export async function hashPassword(pw) {
  const bcrypt = (await import("bcryptjs")).default;
  return bcrypt.hash(pw, 10);
}
export async function comparePassword(pw, hash) {
  const bcrypt = (await import("bcryptjs")).default;
  return bcrypt.compare(pw, hash);
}
