import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const PATCH = api(async (req, { params }) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const data = {};
  for (const k of ["bankName", "accountNumber", "accountHolder", "logoUrl", "qrisUrl", "instructions"]) {
    if (b[k] !== undefined) data[k] = b[k];
  }
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.sortOrder !== undefined) data.sortOrder = Number(b.sortOrder);
  const acc = await db.bankAccount.update({ where: { id: params.id }, data });
  await logActivity(admin.id, "UPDATE_BANK_ACCOUNT", "bank_account", acc.id);
  return ok({ account: acc, message: "Rekening diperbarui." });
});

export const DELETE = api(async (req, { params }) => {
  const admin = await authed("SUPERADMIN");
  const used = await db.payment.count({ where: { bankAccountId: params.id } });
  if (used > 0) {
    await db.bankAccount.update({ where: { id: params.id }, data: { isActive: false } });
    return ok({ message: "Rekening dipakai transaksi, dinonaktifkan saja." });
  }
  await db.bankAccount.delete({ where: { id: params.id } });
  await logActivity(admin.id, "DELETE_BANK_ACCOUNT", "bank_account", params.id);
  return ok({ message: "Rekening dihapus." });
});
