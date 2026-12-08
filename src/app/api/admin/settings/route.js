import { NextResponse } from "next/server";
import { api, authed, body, ok } from "@/lib/api";
import { getSettings, setSetting, DEFAULT_SETTINGS } from "@/lib/settings";
import { logActivity } from "@/lib/notify";

export const GET = api(async () => {
  await authed("SUPERADMIN");
  const settings = await getSettings();
  return NextResponse.json({ ok: true, settings, keys: Object.keys(DEFAULT_SETTINGS) });
});

export const PUT = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  const updated = [];
  for (const [k, v] of Object.entries(b.settings || {})) {
    if (!(k in DEFAULT_SETTINGS)) continue; // hanya key yang dikenal
    await setSetting(k, v);
    updated.push(k);
  }
  await logActivity(admin.id, "UPDATE_SETTINGS", "system", null, { keys: updated });
  return ok({ message: `${updated.length} pengaturan disimpan.` });
});
