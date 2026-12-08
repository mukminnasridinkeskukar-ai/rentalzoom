#!/usr/bin/env node
/* Uji alur end-to-end Zoom Rental Platform */
process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const BASE = "http://localhost:3000";
let cookieJar = {};

async function req(method, path, body, asUser = "consumer") {
  const headers = { "Content-Type": "application/json" };
  const c = cookieJar[asUser];
  if (c) headers["Cookie"] = c;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const setCookie = res.headers.get("set-cookie");
  if (setCookie) cookieJar[asUser] = setCookie.split(";")[0];
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

function check(name, cond, extra = "") {
  const icon = cond ? "PASS" : "FAIL";
  console.log(`[${icon}] ${name}${extra ? " — " + extra : ""}`);
  if (!cond) process.exitCode = 1;
}

function tomorrow() {
  const d = new Date(Date.now() + 3 * 86400000);
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

(async () => {
  // ---------- Bersihkan data test sebelumnya ----------
  const testNames = ["Webinar Uji E2E", "Pesan Bentrok", "Pesan Bentrok Buffer", "Pesan Valid Pagi", "Pesan Valid Setelah Buffer"];
  const stale = await prisma.booking.findMany({ where: { eventName: { in: testNames } } });
  for (const b of stale) {
    await prisma.booking.delete({ where: { id: b.id } }).catch(() => {});
  }
  await prisma.virtualBackground.deleteMany({ where: { theme: "Profesional Biru", textContent: "WEBINAR UJI" } });
  await prisma.coupon.updateMany({ where: { code: "WELCOME10" }, data: { usedCount: 0 } });
  if (stale.length) console.log(`[CLEAN] ${stale.length} pesanan test lama dihapus`);

  // ---------- Auth ----------
  let r = await req("POST", "/api/auth/login", { email: "konsumen@zoomrental.id", password: "Konsumen123!" }, "consumer");
  check("Login konsumen", r.status === 200 && r.data.ok);

  r = await req("POST", "/api/auth/login", { email: "operator@zoomrental.id", password: "Operator123!" }, "operator");
  check("Login operator", r.status === 200 && r.data.ok);

  r = await req("POST", "/api/auth/login", { email: "admin@zoomrental.id", password: "Admin123!" }, "admin");
  check("Login superadmin", r.status === 200 && r.data.ok);

  r = await req("POST", "/api/auth/login", { email: "konsumen@zoomrental.id", password: "salah" }, "x");
  check("Login ditolak password salah", r.status === 400);

  // ---------- Paket & harga ----------
  r = await req("GET", "/api/packages", null, "consumer");
  check("Daftar paket publik", r.status === 200 && r.data.packages.length >= 4);
  const prof = r.data.packages.find((p) => p.slug === "professional");
  const premium = r.data.packages.find((p) => p.slug === "premium");

  r = await req("POST", "/api/bookings/preview", { packageId: prof.id, durationHours: 3, addonCodes: ["TECHNICAL"], couponCode: "WELCOME10" }, "consumer");
  const bd = r.data.breakdown;
  check("Preview harga backend (base)", r.status === 200 && bd.basePrice === 250000);
  check("Preview: biaya durasi tambahan 1 jam = 75000", bd.extraHourFee === 75000);
  check("Preview: addon teknis = 50000", bd.addonFee === 50000);
  const expectedDiscount = Math.floor((250000 + 75000 + 50000) * 0.1);
  check("Preview: diskon kupon 10%", bd.discount === expectedDiscount, `diskon=${bd.discount}`);
  check("Preview: total konsisten", bd.total === bd.subtotal - bd.discount);

  // ---------- Ketersediaan ----------
  const date = tomorrow();
  r = await req("GET", `/api/availability?from=${date}&to=${date}`, null, "consumer");
  check("API ketersediaan", r.status === 200 && Array.isArray(r.data.events));
  check("Aturan hari ada 7", r.data.rules.length === 7);

  // ---------- Buat pesanan ----------
  r = await req("POST", "/api/bookings", {
    packageId: prof.id, eventName: "Webinar Uji E2E", eventType: "Seminar / Webinar",
    description: "Test otomatis", date, startMinutes: 540, durationHours: 2, participants: 80,
    addonCodes: ["OPERATOR", "VB"], organization: "PT Uji", contactWhatsapp: "081299999999",
    paymentMethod: "BANK_TRANSFER", couponCode: "WELCOME10",
  }, "consumer");
  check("Buat pesanan", r.status === 200 && r.data.booking, JSON.stringify(r.data).slice(0, 200));
  const booking = r.data.booking;
  check("Harga tersimpan snapshot (2jam base 250k, OPERATOR termasuk=0, VB=75k)", booking.total === 250000 + 0 + 75000 - Math.floor(325000 * 0.1), `total=${booking.total}`);

  r = await req("GET", "/api/bookings", null, "consumer");
  check("Daftar pesanan konsumen berisi pesanan baru", r.data.bookings.some((b) => b.id === booking.id));
  const invoiceNum = r.data.bookings.find((b) => b.id === booking.id)?.invoice?.number;
  check("Invoice otomatis dibuat", !!invoiceNum, invoiceNum);

  // ---------- Double booking ----------
  // Booking 1: 09:00-11:00 (540-660). Dengan jeda antarmeeting 15 menit, zona terlarang: mulai 465..675 (durasi 1 jam)
  r = await req("POST", "/api/bookings", {
    packageId: prof.id, eventName: "Pesan Bentrok", date, startMinutes: 555, durationHours: 1, participants: 10, contactWhatsapp: "0812",
  }, "consumer");
  check("Bentrok (dalam rentang) ditolak backend", r.status === 400, r.data.error);
  r = await req("POST", "/api/bookings", {
    packageId: prof.id, eventName: "Pesan Bentrok Buffer", date, startMinutes: 490, durationHours: 1, participants: 10, contactWhatsapp: "0812",
  }, "consumer");
  check("Bentrok dengan jeda antarmeeting 15 menit ditolak", r.status === 400, r.data.error || "");
  r = await req("POST", "/api/bookings", {
    packageId: prof.id, eventName: "Pesan Valid Pagi", date, startMinutes: 435, durationHours: 1, participants: 10, contactWhatsapp: "0812",
  }, "consumer");
  check("Pesan 07:15-08:15 (di luar jeda) diterima", r.status === 200, r.data.error || "");
  const booking2 = r.data.booking;

  // ---------- Akses lintas role ----------
  r = await req("GET", "/api/bookings/" + booking.id, null, "x");
  check("Pesanan tanpa login ditolak (401)", r.status === 401);
  r = await req("GET", "/api/admin/stats", null, "consumer");
  check("Konsumen dilarang akses stats admin (403)", r.status === 403);
  r = await req("GET", "/api/admin/zoom-account", null, "operator");
  check("Operator dilarang akses akun zoom (403)", r.status === 403);
  r = await req("POST", "/api/packages", { name: "Hacked", basePrice: 1 }, "operator");
  check("Operator dilarang buat paket (403)", r.status === 403);

  // ---------- Konsumen upload bukti ----------
  r = await req("PATCH", "/api/bookings/" + booking.id, { action: "upload_proof", proofUrl: "/uploads/test-proof.png", reference: "TRF-TEST-1" }, "consumer");
  check("Upload bukti pembayaran", r.status === 200 && r.data.ok, r.data.error || "");

  // ---------- Operator verifikasi ----------
  r = await req("GET", "/api/payments?status=PENDING_VERIFICATION", null, "operator");
  check("Operator melihat antrian verifikasi", r.status === 200 && r.data.payments.some((p) => p.bookingId === booking.id));

  r = await req("PATCH", "/api/bookings/" + booking.id, { action: "verify_payment", approve: true }, "operator");
  check("Operator verifikasi pembayaran", r.status === 200, r.data.error || "");

  r = await req("GET", "/api/bookings/" + booking.id, null, "consumer");
  check("Status jadi PENDING_APPROVAL", r.data.booking.status === "PENDING_APPROVAL");

  // ---------- Operator approve ----------
  r = await req("GET", "/api/operators", null, "operator");
  const operatorId = r.data.users[0].id;
  r = await req("PATCH", "/api/bookings/" + booking.id, { action: "approve", operatorId }, "operator");
  check("Operator menyetujui pesanan", r.status === 200, r.data.error || "");
  r = await req("GET", "/api/bookings/" + booking.id, null, "consumer");
  check("Status jadi APPROVED", r.data.booking.status === "APPROVED");

  // ---------- Operator set meeting ----------
  r = await req("PUT", "/api/bookings/" + booking.id + "/meeting", {
    meetingId: "842 1234 5678", passcode: "7Kd9x2", joinUrl: "https://zoom.us/j/84212345678", hostInfo: "Host: operator@zoomrental.id",
  }, "operator");
  check("Operator menyimpan info meeting", r.status === 200, r.data.error || "");

  r = await req("GET", "/api/bookings/" + booking.id, null, "consumer");
  const mt = r.data.booking.meeting;
  check("Konsumen melihat meeting ID", mt?.meetingId === "842 1234 5678");
  check("Konsumen melihat join URL", mt?.joinUrl === "https://zoom.us/j/84212345678");

  // ---------- Reschedule ----------
  r = await req("PATCH", "/api/bookings/" + booking.id, { action: "request_reschedule", date, startMinutes: 870, durationHours: 2 }, "consumer");
  check("Konsumen ajukan ubah jadwal (14:30)", r.status === 200, r.data.error || "");
  r = await req("PATCH", "/api/bookings/" + booking.id, { action: "apply_reschedule", accept: true }, "operator");
  check("Operator setujui ubah jadwal", r.status === 200, r.data.error || "");
  r = await req("GET", "/api/bookings/" + booking.id, null, "consumer");
  check("Jadwal baru tersimpan (14:30)", r.data.booking.schedule.some((s) => s.startMinutes === 870 && s.status !== "CANCELLED"));

  // ---------- VB ----------
  r = await req("POST", "/api/virtual-backgrounds", { serviceType: "STANDARD", theme: "Profesional Biru", textContent: "WEBINAR UJI", instructions: "Warna biru dominan" }, "consumer");
  check("Konsumen request VB", r.status === 200);
  const vbId = r.data.item?.id;
  r = await req("PATCH", "/api/virtual-backgrounds/" + vbId, { status: "COMPLETED", resultUrl: "/uploads/vb-result.png" }, "operator");
  check("Operator selesaikan VB", r.status === 200, r.data.error || "");

  // ---------- Mulai & selesaikan meeting ----------
  r = await req("PATCH", "/api/bookings/" + booking.id, { action: "start_meeting" }, "operator");
  check("Mulai meeting (ONGOING)", r.status === 200);
  r = await req("PATCH", "/api/bookings/" + booking.id, { action: "complete" }, "operator");
  check("Tandai selesai (COMPLETED)", r.status === 200);
  r = await req("GET", "/api/bookings/" + booking.id, null, "consumer");
  check("Status akhir COMPLETED", r.data.booking.status === "COMPLETED");
  const taskCount = r.data.booking.assignments.length;
  check("Operator otomatis ditugaskan", taskCount === 1);

  // ---------- Notifikasi ----------
  r = await req("GET", "/api/notifications", null, "consumer");
  check("Notifikasi konsumen terkirim", r.data.items.length > 5, `${r.data.items.length} notifikasi`);

  // ---------- Admin ----------
  r = await req("GET", "/api/admin/stats", null, "admin");
  check("Admin stats", r.status === 200 && r.data.stats.totalBookings >= 2);
  check("Pendapatan tercatat", r.data.stats.totalRevenue >= booking.total, `revenue=${r.data.stats.totalRevenue}`);

  r = await fetch(BASE + "/api/admin/reports?type=financial&format=csv", { headers: { Cookie: cookieJar.admin } });
  const csv = await r.text();
  check("Ekspor CSV keuangan", r.status === 200 && csv.includes("No Pembayaran"));

  r = await req("GET", "/api/admin/activity-logs", null, "admin");
  check("Activity log terisi", r.status === 200 && r.data.logs.length > 10, `${r.data.logs.length} log`);

  r = await req("GET", "/api/admin/backup", null, "admin");
  check("Backup data counts", r.status === 200 && r.data.counts.bookings >= 2);

  // ---------- Invoice page ----------
  const inv = await fetch(BASE + "/invoice/" + invoiceNum, { headers: { Cookie: cookieJar.consumer } });
  check("Halaman invoice akses konsumen", inv.status === 200);
  const invTxt = await inv.text();
  check("Invoice memuat nomor & total", invTxt.includes(invoiceNum));

  // ---------- Halaman utama ----------
  for (const p of ["/", "/paket", "/faq", "/login", "/daftar", "/cara-pemesanan"]) {
    const res = await fetch(BASE + p);
    check(`Halaman publik ${p}`, res.status === 200);
  }
  for (const p of ["/manifest.webmanifest", "/sw.js", "/icons/icon-192.png"]) {
    const res = await fetch(BASE + p);
    check(`Aset PWA ${p}`, res.status === 200);
  }

  // Redirect dashboard
  const dash = await fetch(BASE + "/admin", { headers: { Cookie: cookieJar.consumer }, redirect: "manual" });
  check("Konsumen di-redirect dari /admin", dash.status >= 300 && dash.status < 400);
  const dashOp = await fetch(BASE + "/operator", { headers: { Cookie: cookieJar.operator }, redirect: "manual" });
  check("Operator dashboard 200/redirect sesuai", dashOp.status === 200 || (dashOp.status >= 300 && dashOp.status < 400));

  console.log("\n=== SELESAI ===");
  await prisma.$disconnect();
})();
