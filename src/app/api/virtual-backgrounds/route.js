import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { notify, notifyStaff, logActivity } from "@/lib/notify";

/** GET: daftar permintaan virtual background (role-scoped). */
export const GET = api(async (req) => {
  const user = await authed();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";
  const where = {};
  if (user.role === "CONSUMER") where.userId = user.id;
  if (status) where.status = status;
  const items = await db.virtualBackground.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, whatsapp: true } },
      booking: { select: { id: true, bookingNumber: true, eventName: true } },
      operator: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json({ ok: true, items });
});

/** POST: konsumen mengajukan permintaan desain virtual background. */
export const POST = api(async (req) => {
  const user = await authed("CONSUMER");
  const b = await body(req);
  const serviceType = b.serviceType === "CUSTOM_DESIGN" ? "CUSTOM_DESIGN" : "STANDARD";
  const vb = await db.virtualBackground.create({
    data: {
      userId: user.id,
      bookingId: b.bookingId || null,
      serviceType,
      theme: b.theme || null,
      textContent: b.textContent || null,
      instructions: b.instructions || null,
      logoUrl: b.logoUrl || null,
      referenceUrl: b.referenceUrl || null,
      status: "REQUESTED",
    },
  });
  await notifyStaff("Permintaan Virtual Background Baru", `${user.name} mengajukan desain virtual background (${serviceType === "CUSTOM_DESIGN" ? "Desain Custom" : "Standar"}).`, "INFO", "/operator/virtual-background");
  await notify(user.id, "Permintaan Desain Diterima", "Permintaan virtual background Anda telah diterima dan akan dikerjakan oleh operator.", "INFO", "/app/virtual-background");
  await logActivity(user.id, "REQUEST_VB", "virtual_background", vb.id);
  return ok({ item: vb });
});
