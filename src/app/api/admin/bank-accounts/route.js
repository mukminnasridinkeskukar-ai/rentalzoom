import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const GET = api(async () => {
  await authed(["OPERATOR", "SUPERADMIN"]);
  const accounts = await db.bankAccount.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ ok: true, accounts });
});

export const POST = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  if (!b.bankName || !b.accountNumber || !b.accountHolder) return bad("Nama bank, nomor rekening, dan pemilik wajib diisi");
  const acc = await db.bankAccount.create({
    data: {
      bankName: String(b.bankName).trim(),
      accountNumber: String(b.accountNumber).trim(),
      accountHolder: String(b.accountHolder).trim(),
      logoUrl: b.logoUrl || null,
      qrisUrl: b.qrisUrl || null,
      instructions: b.instructions || null,
      isActive: b.isActive !== false,
      sortOrder: Number(b.sortOrder) || 0,
    },
  });
  await logActivity(admin.id, "CREATE_BANK_ACCOUNT", "bank_account", acc.id);
  return ok({ account: acc });
});
