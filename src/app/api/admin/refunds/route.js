import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { notify, logActivity } from "@/lib/notify";

/** GET: daftar refund. */
export const GET = api(async () => {
  await authed("SUPERADMIN");
  const refunds = await db.refund.findMany({
    include: { booking: { include: { user: { select: { name: true, email: true } } } }, payment: true, processedBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ ok: true, refunds });
});

/** PATCH: proses refund. */
export const PATCH = api(async (req) => {
  const admin = await authed("SUPERADMIN");
  const b = await body(req);
  if (!b.id) return bad("ID refund wajib diisi");
  const refund = await db.refund.findUnique({ where: { id: b.id }, include: { booking: true } });
  if (!refund) return bad("Refund tidak ditemukan", 404);
  const status = ["PROCESSED", "REJECTED"].includes(b.status) ? b.status : null;
  if (!status) return bad("Status refund tidak valid");

  await db.refund.update({
    where: { id: refund.id },
    data: { status, processedById: admin.id, processedAt: new Date() },
  });
  if (status === "PROCESSED" && refund.paymentId) {
    await db.payment.update({ where: { id: refund.paymentId }, data: { status: "REFUNDED" } });
    await db.invoice.updateMany({ where: { bookingId: refund.bookingId }, data: { status: "REFUNDED" } });
  }
  await notify(refund.booking.userId,
    status === "PROCESSED" ? "Refund Diproses" : "Refund Ditolak",
    status === "PROCESSED"
      ? `Refund untuk pesanan ${refund.booking.bookingNumber} sebesar Rp ${refund.amount.toLocaleString("id-ID")} telah diproses.`
      : `Permintaan refund pesanan ${refund.booking.bookingNumber} ditolak admin.`,
    status === "PROCESSED" ? "SUCCESS" : "WARNING",
    "/app/pesanan/" + refund.bookingId
  );
  await logActivity(admin.id, status === "PROCESSED" ? "PROCESS_REFUND" : "REJECT_REFUND", "refund", refund.id);
  return ok({ message: status === "PROCESSED" ? "Refund ditandai selesai diproses." : "Refund ditolak." });
});
