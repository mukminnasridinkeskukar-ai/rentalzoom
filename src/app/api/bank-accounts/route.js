import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authed, api } from "@/lib/api";

/** GET /api/bank-accounts — rekening aktif untuk semua pengguna login (tampilan pembayaran). */
export const GET = api(async () => {
  await authed();
  const accounts = await db.bankAccount.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ ok: true, accounts });
});
