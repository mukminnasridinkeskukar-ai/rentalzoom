import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";
import { api } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const POST = api(async () => {
  const user = await getSessionUser();
  if (user) await logActivity(user.id, "LOGOUT", "user", user.id);
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
});
