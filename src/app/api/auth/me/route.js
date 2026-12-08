import { NextResponse } from "next/server";
import { getSessionUser, publicUser } from "@/lib/auth";
import { api } from "@/lib/api";

export const GET = api(async () => {
  const user = await getSessionUser();
  return NextResponse.json({ ok: true, user: publicUser(user) });
});
