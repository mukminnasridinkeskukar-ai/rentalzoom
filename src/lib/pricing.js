import { db } from "./db";
import { getSettings, getSetting } from "./settings";
import { hhmmToMinutes, genNumber } from "./constants";

/**
 * Menghitung harga lengkap di BACKEND (frontend tidak dipercaya).
 * body: { packageSlug|packageId, durationHours, addonCodes[], couponCode }
 */
export async function computePrice({ packageId, durationHours, addonCodes = [], couponCode = null }) {
  const pkg = await db.zoomPackage.findUnique({ where: { id: packageId } });
  if (!pkg || !pkg.isActive) throw new Error("Paket tidak valid atau tidak aktif");

  const dur = Math.max(0.5, Number(durationHours) || pkg.baseDurationHours);
  const settings = await getSettings();

  const extraHours = Math.max(0, dur - pkg.baseDurationHours);
  const extraHourFee = Math.round(extraHours * pkg.extraHourPrice);
  const basePrice = pkg.basePrice;

  const included = JSON.parse(pkg.includedAddons || "[]");
  const addonLines = [];
  let addonFee = 0;
  if (addonCodes.length) {
    const addons = await db.addonService.findMany({ where: { code: { in: addonCodes }, isActive: true } });
    for (const code of addonCodes) {
      const a = addons.find((x) => x.code === code);
      if (!a) continue;
      const isIncluded = included.includes(code);
      const price = isIncluded ? 0 : a.price;
      addonFee += price;
      addonLines.push({ code: a.code, name: a.name, price, included: isIncluded });
    }
  }

  const subtotal = basePrice + extraHourFee + addonFee;
  let discount = 0;
  let couponApplied = null;
  if (couponCode) {
    const c = await db.coupon.findUnique({ where: { code: couponCode.toUpperCase() } });
    const now = new Date();
    const valid =
      c && c.isActive &&
      (!c.validFrom || now >= new Date(c.validFrom)) &&
      (!c.validUntil || now <= new Date(c.validUntil)) &&
      (c.usageLimit == null || c.usedCount < c.usageLimit) &&
      subtotal >= (c.minAmount || 0);
    if (!valid) throw new Error("Kode promo tidak valid atau sudah kedaluwarsa");
    discount = c.type === "PERCENT" ? Math.floor((subtotal * c.value) / 100) : c.value;
    if (c.maxDiscount) discount = Math.min(discount, c.maxDiscount);
    discount = Math.min(discount, subtotal);
    couponApplied = { code: c.code, type: c.type, value: c.value, discount };
  }

  const total = subtotal - discount;

  const breakdown = {
    packageName: pkg.name,
    basePriceLabel: `Paket ${pkg.name}`,
    basePrice, baseDurationHours: pkg.baseDurationHours,
    durationHours: dur, extraHours, extraHourPrice: pkg.extraHourPrice, extraHourFee,
    addonLines, addonFee,
    subtotal, discount, couponCode: couponApplied?.code || null, total,
  };
  return { pkg, breakdown, settings, coupon: couponApplied };
}

/** Validasi ketersediaan jadwal: aturan operasional, maintenance, dan bentrok. */
export async function validateSchedule({ date, startMinutes, durationHours, excludeBookingId = null }) {
  const settings = await getSettings();
  const endMinutes = startMinutes + Math.round(durationHours * 60);
  const d = new Date(date + "T00:00:00+07:00");
  const dow = d.getDay();

  const rule = await db.availabilityRule.findUnique({ where: { dayOfWeek: dow } });
  if (!rule || !rule.isOpen) throw new Error("Tanggal yang dipilih tidak buka untuk pemesanan");

  const open = hhmmToMinutes(rule.openTime);
  const close = hhmmToMinutes(rule.closeTime);
  if (startMinutes < open || endMinutes > close)
    throw new Error(`Jadwal harus berada dalam jam operasional ${rule.openTime}-${rule.closeTime}`);
  if (rule.breakStart && rule.breakEnd) {
    const bs = hhmmToMinutes(rule.breakStart), be = hhmmToMinutes(rule.breakEnd);
    if (startMinutes < be && endMinutes > bs)
      throw new Error(`Jadwal tidak boleh bertabrakan dengan jam istirahat ${rule.breakStart}-${rule.breakEnd}`);
  }

  if (durationHours < settings.minDurationHours || durationHours > settings.maxDurationHours)
    throw new Error(`Durasi harus antara ${settings.minDurationHours} - ${settings.maxDurationHours} jam`);

  const now = new Date();
  const startAt = new Date(date + "T00:00:00+07:00");
  startAt.setMinutes(startMinutes);
  const aheadMs = (settings.minBookingAheadHours || 0) * 3600 * 1000;
  if (startAt.getTime() - now.getTime() < aheadMs)
    throw new Error(`Pemesanan minimal ${settings.minBookingAheadHours} jam sebelum jadwal`);

  // Maintenance / libur
  const blocks = await db.maintenanceSchedule.findMany({ where: { date } });
  for (const b of blocks) {
    if (startMinutes < b.endMinutes && endMinutes > b.startMinutes)
      throw new Error(b.type === "HOLIDAY" ? "Tanggal tersebut adalah hari libur" : "Jadwal sedang dalam masa maintenance");
  }

  // Batas pemesanan harian
  if (settings.dailyBookingLimit > 0) {
    const count = await db.bookingSchedule.count({
      where: { date, booking: { status: { in: ["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED", "ONGOING"] } } },
    });
    if (count >= settings.dailyBookingLimit)
      throw new Error("Batas pemesanan harian untuk tanggal ini sudah tercapai");
  }

  await assertNoConflict({ date, startMinutes, endMinutes, excludeBookingId, buffer: settings.bufferMinutes || 0 });
  return { endMinutes, settings };
}

/** Cek bentrok slot termasuk buffer jeda antarmeeting. */
export async function assertNoConflict({ date, startMinutes, endMinutes, excludeBookingId = null, buffer = 0 }) {
  const rows = await db.bookingSchedule.findMany({
    where: {
      date,
      status: { not: "CANCELLED" },
      booking: {
        status: { in: ["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED", "ONGOING"] },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
    },
    include: { booking: { select: { id: true, bookingNumber: true, status: true, reservationExpiry: true } } },
  });
  for (const r of rows) {
    if (r.booking.status === "PENDING_PAYMENT" && r.booking.reservationExpiry && new Date(r.booking.reservationExpiry) < new Date())
      continue; // reservasi kedaluwarsa -> slot bebas
    const bStart = r.startMinutes - buffer;
    const bEnd = r.endMinutes + buffer;
    if (startMinutes < bEnd && endMinutes > bStart) {
      throw new Error(
        `Jadwal bentrok dengan pesanan ${r.booking.bookingNumber} (${r.booking.status.replace(/_/g, " ")}). Silakan pilih waktu lain.`
      );
    }
  }
  return true;
}

/** Versi transaksional dari assertNoConflict (dipanggil dalam tx). */
async function assertNoConflictTx(tx, { date, startMinutes, endMinutes, buffer, excludeBookingId = null }) {
  const rows = await tx.bookingSchedule.findMany({
    where: {
      date,
      status: { not: "CANCELLED" },
      booking: {
        status: { in: ["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED", "ONGOING"] },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
    },
    include: { booking: { select: { id: true, bookingNumber: true, status: true, reservationExpiry: true } } },
  });
  for (const r of rows) {
    if (r.booking.status === "PENDING_PAYMENT" && r.booking.reservationExpiry && new Date(r.booking.reservationExpiry) < new Date())
      continue; // reservasi kedaluwarsa -> slot bebas
    const bStart = r.startMinutes - buffer;
    const bEnd = r.endMinutes + buffer;
    if (startMinutes < bEnd && endMinutes > bStart) {
      throw new Error(`Jadwal bentrok dengan pesanan ${r.booking.bookingNumber}. Silakan pilih waktu lain.`);
    }
  }
  return true;
}

/** Buat pesanan: validasi, hitung harga, simpan snapshot, invoice, payment, schedule. */
export async function createBookingTx(user, body) {
  const { pkg, breakdown, settings, coupon } = await computePrice({
    packageId: body.packageId,
    durationHours: body.durationHours,
    addonCodes: body.addonCodes || [],
    couponCode: body.couponCode || null,
  });

  const date = String(body.date || "").slice(0, 10);
  const startMinutes = Number(body.startMinutes);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Tanggal tidak valid");
  if (isNaN(startMinutes) || startMinutes < 0 || startMinutes > 1439) throw new Error("Jam mulai tidak valid");

  const dbUser = await db.user.findUnique({ where: { id: user.id } });
  if (!dbUser || dbUser.status !== "ACTIVE") throw new Error("Akun tidak aktif");

  if (body.participants > pkg.maxParticipants)
    throw new Error(`Jumlah peserta melebihi kapasitas paket (${pkg.maxParticipants} peserta)`);

  // Validasi jadwal + konflik (transaksi dilakukan saat simpan)
  const booking = await db.$transaction(async (tx) => {
    // re-check conflict dalam transaksi
    const endMinutes = startMinutes + Math.round(body.durationHours * 60);
    await assertNoConflictTx(tx, { date, startMinutes, endMinutes, buffer: settings.bufferMinutes || 0 });

    const now = new Date();
    const expiry = new Date(now.getTime() + (settings.reservationTimeoutMinutes || 60) * 60000);
    const bookingNumber = genNumber("ZB");

    const created = await tx.booking.create({
      data: {
        bookingNumber,
        userId: user.id,
        packageId: pkg.id,
        packageName: pkg.name,
        eventName: String(body.eventName || "").slice(0, 200),
        eventType: body.eventType || null,
        description: body.description || null,
        participants: Math.max(1, Number(body.participants) || 1),
        organization: body.organization || null,
        logoUrl: body.logoUrl || null,
        notes: body.notes || null,
        contactWhatsapp: body.contactWhatsapp || dbUser.whatsapp || null,
        status: "PENDING_PAYMENT",
        priceSnapshot: JSON.stringify(breakdown),
        basePrice: breakdown.basePrice,
        extraHours: breakdown.extraHours,
        extraHourFee: breakdown.extraHourFee,
        addonFee: breakdown.addonFee,
        discount: breakdown.discount,
        couponCode: breakdown.couponCode,
        total: breakdown.total,
        reservationExpiry: expiry,
        schedule: {
          create: { date, startMinutes, endMinutes, status: "RESERVED" },
        },
        addons: {
          create: breakdown.addonLines.map((l) => ({
            addonId: null,
            name: l.name,
            price: l.price,
            included: l.included,
          })),
        },
      },
    });

    await tx.payment.create({
      data: {
        paymentNumber: genNumber("PAY"),
        bookingId: created.id,
        amount: breakdown.total,
        method: body.paymentMethod || "BANK_TRANSFER",
        status: "PENDING",
        expiredAt: expiry,
      },
    });
    await tx.invoice.create({
      data: {
        number: genNumber("INV"),
        bookingId: created.id,
        amount: breakdown.total,
        status: "UNPAID",
        dueAt: expiry,
      },
    });

    if (coupon) {
      await tx.coupon.update({ where: { code: coupon.code }, data: { usedCount: { increment: 1 } } });
    }
    await tx.bookingStatusLog.create({
      data: { bookingId: created.id, fromStatus: null, toStatus: "PENDING_PAYMENT", byUserId: user.id, byName: user.name, note: "Pesanan dibuat, menunggu pembayaran" },
    });
    return created;
  });

  return booking;
}

