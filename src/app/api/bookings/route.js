import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { createBookingTx } from "@/lib/pricing";
import { notify, notifyStaff, logActivity, ensureMeetingReminders } from "@/lib/notify";
import { getSettings } from "@/lib/settings";

/**
 * GET /api/bookings — daftar pesanan (role-scoped) dengan pencarian & filter.
 * Query: status, q, from, to
 */
export const GET = api(async (req) => {
  const user = await authed();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "";
  const q = (searchParams.get("q") || "").trim();
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where = {};
  if (user.role === "CONSUMER") where.userId = user.id;
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { bookingNumber: { contains: q } },
      { eventName: { contains: q } },
      { user: { is: { name: { contains: q } } } },
      { user: { is: { email: { contains: q } } } },
    ];
  }
  if (from || to) {
    const dateFilter = {};
    if (from) dateFilter.gte = from;
    if (to) dateFilter.lte = to;
    where.schedule = { some: { date: dateFilter } };
  }

  const bookings = await db.booking.findMany({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, whatsapp: true } },
      schedule: true,
      addons: true,
      meeting: true,
      payments: { orderBy: { createdAt: "desc" } },
      invoice: true,
      assignments: { include: { operator: { select: { id: true, name: true } } } },
      refunds: true,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  // Lepaskan reservasi kedaluwarsa (lazy expiry)
  const now = new Date();
  const stale = bookings.filter((b) => b.status === "PENDING_PAYMENT" && b.reservationExpiry && new Date(b.reservationExpiry) < now);
  for (const b of stale) {
    await db.$transaction([
      db.booking.update({ where: { id: b.id }, data: { status: "EXPIRED" } }),
      db.bookingSchedule.updateMany({ where: { bookingId: b.id }, data: { status: "CANCELLED" } }),
      db.payment.updateMany({ where: { bookingId: b.id, status: { in: ["PENDING", "PENDING_VERIFICATION"] } }, data: { status: "EXPIRED" } }),
      db.invoice.updateMany({ where: { bookingId: b.id }, data: { status: "EXPIRED" } }),
      db.bookingStatusLog.create({ data: { bookingId: b.id, fromStatus: "PENDING_PAYMENT", toStatus: "EXPIRED", note: "Batas waktu pembayaran habis, jadwal dilepaskan" } }),
    ]);
    await notify(b.userId, "Pesanan Kedaluwarsa", `Pesanan ${b.bookingNumber} kedaluwarsa karena tidak dibayar dalam batas waktu. Jadwal telah dilepaskan.`, "WARNING", "/app/pesanan/" + b.id);
    b.status = "EXPIRED";
  }

  if (user.role === "CONSUMER") await ensureMeetingReminders(user.id);

  // Jadwal aktif (non-cancelled) selalu di depan agar UI menampilkan jadwal berlaku
  for (const b of bookings) {
    if (b.schedule?.length > 1) b.schedule = [...b.schedule].sort((x, y) => (x.status === "CANCELLED") - (y.status === "CANCELLED"));
  }

  return NextResponse.json({ ok: true, bookings });
});

/** POST /api/bookings — buat pesanan baru (konsumen). */
export const POST = api(async (req) => {
  const user = await authed("CONSUMER");
  const b = await body(req);

  if (!b.packageId) return bad("Paket wajib dipilih");
  if (!b.eventName || String(b.eventName).trim().length < 3) return bad("Nama acara wajib diisi (min. 3 karakter)");
  if (!b.date) return bad("Tanggal penggunaan wajib dipilih");
  if (b.startMinutes === undefined || b.startMinutes === null) return bad("Jam mulai wajib dipilih");
  if (!b.durationHours) return bad("Durasi wajib dipilih");
  if (!b.participants || Number(b.participants) < 1) return bad("Estimasi jumlah peserta wajib diisi");

  const booking = await createBookingTx(user, b);

  await notify(
    user.id,
    "Pesanan Berhasil Dibuat",
    `Pesanan ${booking.bookingNumber} untuk acara "${booking.eventName}" berhasil dibuat. Total pembayaran Rp ${booking.total.toLocaleString("id-ID")}. Silakan selesaikan pembayaran sebelum ${booking.reservationExpiry ? new Date(booking.reservationExpiry).toLocaleString("id-ID") : "batas waktu"}.`,
    "SUCCESS",
    "/app/pesanan/" + booking.id
  );
  await notifyStaff(
    "Pemesanan Baru",
    `Pesanan baru ${booking.bookingNumber} dari ${user.name} — ${booking.eventName} (Rp ${booking.total.toLocaleString("id-ID")}).`,
    "INFO",
    "/operator/pesanan/" + booking.id
  );
  await logActivity(user.id, "CREATE_BOOKING", "booking", booking.id, { bookingNumber: booking.bookingNumber });

  return ok({ booking });
});
