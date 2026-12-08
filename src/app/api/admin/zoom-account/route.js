import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/** GET: info akun Zoom utama (secrets disamarkan). */
export const GET = api(async () => {
  await authed("SUPERADMIN");
  const acc = await db.zoomAccount.findFirst();
  if (!acc) return NextResponse.json({ ok: true, account: null, apiConfigured: false });
  const { apiClientSecret, ...safe } = acc;
  return NextResponse.json({
    ok: true,
    account: { ...safe, apiClientSecret: apiClientSecret ? "••••••••" + apiClientSecret.slice(-4) : null, hasSecret: !!apiClientSecret },
    apiConfigured: acc.apiEnabled && !!acc.apiAccountId && !!acc.apiClientId && !!acc.apiClientSecret,
  });
});

/** PUT: simpan pengaturan akun Zoom utama. */
export const PUT = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const existing = await db.zoomAccount.findFirst();
  const data = {};
  for (const k of ["name", "email", "licenseInfo", "notes", "verifiedEmail"]) if (b[k] !== undefined) data[k] = b[k];
  for (const k of ["capacityParticipants", "concurrencyLimit"]) if (b[k] !== undefined) data[k] = Number(b[k]);
  if (b.status && ["ACTIVE", "INACTIVE", "MAINTENANCE"].includes(b.status)) data.status = b.status;
  if (b.apiEnabled !== undefined) data.apiEnabled = !!b.apiEnabled;
  for (const k of ["apiAccountId", "apiClientId"]) if (b[k] !== undefined) data[k] = b[k] || null;
  // Secret hanya ditimpa jika diisi (bukan placeholder)
  if (b.apiClientSecret && !/••••/.test(b.apiClientSecret)) data.apiClientSecret = b.apiClientSecret;

  const acc = existing
    ? await db.zoomAccount.update({ where: { id: existing.id }, data })
    : await db.zoomAccount.create({
        data: {
          name: b.name || "Akun Zoom Utama",
          email: b.email || "",
          ...data,
        },
      });
  await logActivity(admin.id, "UPDATE_ZOOM_ACCOUNT", "zoom_account", acc.id);
  return ok({ message: "Pengaturan akun Zoom disimpan." });
});
