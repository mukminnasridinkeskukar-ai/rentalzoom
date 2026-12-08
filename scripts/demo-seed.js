/* Polishing seed: bersihkan artefak test, buat data demo realistis */
process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function dayStr(offsetDays) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function genNumber(prefix) {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `${prefix}-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
}

async function main() {
  console.log("Membersihkan artefak test...");
  const testNames = ["Webinar Uji E2E", "Pesan Bentrok", "Pesan Bentrok Buffer", "Pesan Valid Pagi", "Pesan Valid Setelah Buffer"];
  const stale = await prisma.booking.findMany({ where: { eventName: { in: testNames } } });
  for (const b of stale) await prisma.booking.delete({ where: { id: b.id } }).catch(() => {});
  await prisma.virtualBackground.deleteMany({ where: { instructions: "Warna biru dominan" } });
  await prisma.coupon.updateMany({ where: { code: "WELCOME10" }, data: { usedCount: 0 } });
  await prisma.activityLog.deleteMany({ where: { action: { in: ["LOGIN", "LOGOUT"] }, user: { email: "konsumen@zoomrental.id" } } });
  console.log(`  ${stale.length} pesanan test dihapus`);

  const consumer = await prisma.user.findUnique({ where: { email: "konsumen@zoomrental.id" } });
  const operator = await prisma.user.findUnique({ where: { email: "operator@zoomrental.id" } });
  const premium = await prisma.zoomPackage.findUnique({ where: { slug: "premium" } });
  const professional = await prisma.zoomPackage.findUnique({ where: { slug: "professional" } });
  const basic = await prisma.zoomPackage.findUnique({ where: { slug: "basic" } });
  const bank = await prisma.bankAccount.findFirst({ where: { isActive: true } });

  const existingDemo = await prisma.booking.count({ where: { eventName: { startsWith: "[DEMO]" } } });
  if (existingDemo > 0) { console.log("Data demo sudah ada, dilewati."); return; }

  async function makeDemo({ name, pkg, date, start, dur, status, withMeeting, daysAgoCreated }) {
    const duration = dur;
    const extra = Math.max(0, duration - pkg.baseDurationHours);
    const extraFee = Math.round(extra * pkg.extraHourPrice);
    const snapshot = {
      packageName: pkg.name, basePriceLabel: `Paket ${pkg.name}`, basePrice: pkg.basePrice,
      baseDurationHours: pkg.baseDurationHours, durationHours: duration, extraHours: extra,
      extraHourPrice: pkg.extraHourPrice, extraHourFee: extraFee, addonLines: [], addonFee: 0, subtotal: pkg.basePrice + extraFee, discount: 0, total: pkg.basePrice + extraFee,
    };
    const total = snapshot.total;
    const created = new Date(Date.now() - daysAgoCreated * 86400000);
    const b = await prisma.booking.create({
      data: {
        bookingNumber: genNumber("ZB"), userId: consumer.id, packageId: pkg.id, packageName: pkg.name,
        eventName: "[DEMO] " + name, eventType: name.includes("Webinar") ? "Seminar / Webinar" : "Rapat Perusahaan",
        description: "Data demonstrasi sistem.", participants: Math.min(300, Math.max(10, Math.round(total / 5000))),
        organization: "PT Maju Bersama", contactWhatsapp: "6281234567893",
        status,
        priceSnapshot: JSON.stringify(snapshot),
        basePrice: pkg.basePrice, extraHours: extra, extraHourFee: extraFee, addonFee: 0, discount: 0, total,
        createdAt: created,
        schedule: { create: { date, startMinutes: start, endMinutes: start + Math.round(duration * 60), status: ["APPROVED", "ONGOING"].includes(status) ? "CONFIRMED" : status === "COMPLETED" ? "DONE" : "RESERVED" } },
      },
    });
    if (status !== "PENDING_PAYMENT") {
      await prisma.payment.create({ data: { paymentNumber: genNumber("PAY"), bookingId: b.id, amount: total, method: "BANK_TRANSFER", status: "SUCCESS", bankAccountId: bank?.id, paidAt: created, verifiedById: operator.id, verifiedAt: created } });
      await prisma.invoice.create({ data: { number: genNumber("INV"), bookingId: b.id, amount: total, status: "PAID", issuedAt: created } });
    } else {
      await prisma.payment.create({ data: { paymentNumber: genNumber("PAY"), bookingId: b.id, amount: total, method: "BANK_TRANSFER", status: "PENDING", bankAccountId: bank?.id, expiredAt: new Date(Date.now() + 3600 * 1000) } });
      await prisma.invoice.create({ data: { number: genNumber("INV"), bookingId: b.id, amount: total, status: "UNPAID", issuedAt: created } });
    }
    if (withMeeting) {
      await prisma.zoomMeeting.create({
        data: { bookingId: b.id, meetingId: "842" + Math.floor(10000000 + Math.random() * 9000000), passcode: Math.random().toString(36).slice(2, 8), joinUrl: "https://zoom.us/j/" + Math.floor(10000000000 + Math.random() * 90000000000), hostInfo: "Host: " + operator.email, status: status === "COMPLETED" ? "ENDED" : "SCHEDULED", source: "MANUAL" },
      });
    }
    const log = (to, note) => ({ bookingId: b.id, toStatus: to, note, byName: "Sistem (demo)", createdAt: created });
    await prisma.bookingStatusLog.createMany({ data: [log("PENDING_PAYMENT", "Pesanan dibuat")] });
    return b;
  }

  // 1. Completed (2 hari lalu)
  const c1 = await makeDemo({ name: "Webinar Nasional Digital 2026", pkg: premium, date: dayStr(-2), start: 540, dur: 3, status: "COMPLETED", withMeeting: true, daysAgoCreated: 5 });
  // 2. Approved + meeting (besok)
  const c2 = await makeDemo({ name: "Rapat Evaluasi Q4 Direksi", pkg: professional, date: dayStr(1), start: 540, dur: 2, status: "APPROVED", withMeeting: true, daysAgoCreated: 1 });
  // 3. Pending payment (5 hari lagi)
  const c3 = await makeDemo({ name: "Kelas Online Desain Grafis", pkg: basic, date: dayStr(5), start: 780, dur: 2, status: "PENDING_PAYMENT", withMeeting: false, daysAgoCreated: 0 });
  // 4. VB request in progress
  await prisma.virtualBackground.create({
    data: { userId: consumer.id, bookingId: c2.id, serviceType: "STANDARD", theme: "Modern Minimalis", textContent: "RAPAT EVALUASI Q4", instructions: "Gunakan logo PT Maju Bersama di kiri atas, latar putih bersih dengan aksen biru.", status: "IN_PROGRESS", operatorId: operator.id },
  });

  console.log("Data demo dibuat:");
  console.log("  - " + c1.bookingNumber + " [DEMO] Webinar Nasional (COMPLETED)");
  console.log("  - " + c2.bookingNumber + " [DEMO] Rapat Evaluasi Q4 (APPROVED + meeting)");
  console.log("  - " + c3.bookingNumber + " [DEMO] Kelas Online Desain (PENDING_PAYMENT)");
  console.log("  - 1 permintaan virtual background (IN_PROGRESS)");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
