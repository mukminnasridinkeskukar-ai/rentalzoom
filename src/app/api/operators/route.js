import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authed, api } from "@/lib/api";

/** GET /api/operators — daftar operator aktif (untuk assignment tugas). */
export const GET = api(async () => {
  await authed(["OPERATOR", "SUPERADMIN"]);
  const users = await db.user.findMany({
    where: { role: "OPERATOR", status: "ACTIVE" },
    select: { id: true, name: true, email: true, whatsapp: true, operatorProfile: true, _count: { select: { assignments: true } } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ ok: true, users });
});
