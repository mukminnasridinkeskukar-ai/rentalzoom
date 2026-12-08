import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";

/** Bungkus handler API dengan error handling seragam. */
export function api(handler) {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (e) {
      console.error("[API Error]", e?.message || e);
      const msg = e?.message || "Terjadi kesalahan pada server";
      const status =
        e?.status ||
        (/tidak|harus|bentrok|melebihi|invalid|tidak valid|tidak aktif|wajib|minimal|dilarang|sudah|tidak dapat/i.test(msg) ? 400 : 500);
      return NextResponse.json({ error: msg }, { status });
    }
  };
}

export async function authed(roles = null) {
  const { requireUser } = await import("./auth");
  const { user, error } = await requireUser(roles);
  if (error === "UNAUTHORIZED") {
    throw Object.assign(new Error("Silakan login terlebih dahulu"), { status: 401 });
  }
  if (error === "FORBIDDEN") {
    throw Object.assign(new Error("Anda tidak memiliki hak akses"), { status: 403 });
  }
  return user;
}

export function ok(data) {
  return NextResponse.json({ ok: true, ...data });
}

export function bad(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Parse JSON body aman. */
export async function body(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

export const ACTIVE_STATUSES = ["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED", "ONGOING"];
