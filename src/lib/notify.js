import { db } from "./db";

/** Buat notifikasi in-app untuk satu atau banyak user. */
export async function notify(userIds, title, message, type = "INFO", link = null) {
  const ids = Array.isArray(userIds) ? userIds : [userIds];
  const data = ids.filter(Boolean).map((userId) => ({ userId, title, message, type, link }));
  if (data.length) await db.notification.createMany({ data });
}

/** Notifikasi ke semua operator + superadmin. */
export async function notifyStaff(title, message, type = "INFO", link = null) {
  const staff = await db.user.findMany({
    where: { role: { in: ["OPERATOR", "SUPERADMIN"] }, status: "ACTIVE" },
    select: { id: true },
  });
  await notify(staff.map((s) => s.id), title, message, type, link);
}

/** Catat aktivitas ke activity log. */
export async function logActivity(userId, action, entity = null, entityId = null, meta = null) {
  try {
    await db.activityLog.create({
      data: { userId: userId || null, action, entity, entityId, meta: meta ? JSON.stringify(meta) : null },
    });
  } catch (e) {
    console.error("logActivity failed", e);
  }
}

/**
 * Pengingat otomatis: dipanggil saat dashboard konsumen/operator dibuka.
 * Membuat notifikasi sekali untuk meeting yang dimulai < 24 jam lagi.
 */
export async function ensureMeetingReminders(userId) {
  const now = new Date();
  const in24 = new Date(now.getTime() + 24 * 3600 * 1000);
  const bookings = await db.booking.findMany({
    where: {
      userId,
      status: { in: ["APPROVED", "ONGOING"] },
      meeting: { status: "SCHEDULED" },
    },
    include: { meeting: true, schedule: true },
  });
  for (const b of bookings) {
    const sch = b.schedule[0];
    if (!sch) continue;
    const start = new Date(sch.date + "T00:00:00+07:00");
    start.setMinutes(sch.startMinutes);
    if (start > now && start <= in24) {
      const exists = await db.notification.findFirst({
        where: { userId, title: "Pengingat Meeting", message: { contains: b.bookingNumber } },
      });
      if (!exists) {
        await notify(
          userId,
          "Pengingat Meeting",
          `Meeting Anda (${b.bookingNumber} - ${b.eventName}) dimulai kurang dari 24 jam lagi. Pastikan Anda siap bergabung tepat waktu.`,
          "WARNING",
          "/app/pesanan/" + b.id
        );
      }
    }
  }
}
