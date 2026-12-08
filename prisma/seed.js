/* Seed data awal Zoom Rental Platform */
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Zoom Rental Platform...");

  // ---- Pengguna demo ----
  const password = (pw) => bcrypt.hashSync(pw, 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@zoomrental.id" },
    update: {},
    create: {
      name: "Superadmin", email: "admin@zoomrental.id",
      passwordHash: password("Admin123!"), role: "SUPERADMIN", whatsapp: "6281234567890",
    },
  });
  const operator = await prisma.user.upsert({
    where: { email: "operator@zoomrental.id" },
    update: {},
    create: {
      name: "Andi Operator", email: "operator@zoomrental.id",
      passwordHash: password("Operator123!"), role: "OPERATOR", whatsapp: "6281234567891",
      operatorProfile: { create: { employeeId: "OPR-001", skills: "Host Zoom, Co-Host, Troubleshooting", workSchedule: "Senin-Sabtu 08:00-21:00" } },
    },
  });
  const operator2 = await prisma.user.upsert({
    where: { email: "operator2@zoomrental.id" },
    update: {},
    create: {
      name: "Sari Operator", email: "operator2@zoomrental.id",
      passwordHash: password("Operator123!"), role: "OPERATOR", whatsapp: "6281234567892",
      operatorProfile: { create: { employeeId: "OPR-002", skills: "Desain Virtual Background, Support", workSchedule: "Senin-Jumat 08:00-17:00" } },
    },
  });
  const consumer = await prisma.user.upsert({
    where: { email: "konsumen@zoomrental.id" },
    update: {},
    create: {
      name: "Budi Konsumen", email: "konsumen@zoomrental.id",
      passwordHash: password("Konsumen123!"), role: "CONSUMER", whatsapp: "6281234567893",
      customerProfile: { create: { organization: "PT Maju Bersama" } },
    },
  });

  // ---- Paket ----
  const packages = [
    {
      name: "Basic", slug: "basic", basePrice: 100000, baseDurationHours: 1, extraHourPrice: 40000, maxParticipants: 50,
      description: "Sewa Zoom sederhana untuk rapat dan kelas online",
      features: JSON.stringify(["Sewa Zoom meeting", "Link meeting + passcode", "Tanpa operator", "Durasi fleksibel"]),
      includedAddons: "[]", sortOrder: 1,
    },
    {
      name: "Professional", slug: "professional", basePrice: 250000, baseDurationHours: 2, extraHourPrice: 75000, maxParticipants: 100,
      description: "Untuk seminar dan rapat resmi dengan dukungan operator",
      features: JSON.stringify(["Sewa Zoom meeting", "Bantuan operator (host/co-host)", "Dukungan teknis", "Kapasitas 100 peserta"]),
      includedAddons: JSON.stringify(["OPERATOR"]), badge: "Terpopuler", sortOrder: 2,
    },
    {
      name: "Premium", slug: "premium", basePrice: 500000, baseDurationHours: 3, extraHourPrice: 100000, maxParticipants: 300,
      description: "Paket lengkap untuk acara besar dengan virtual background",
      features: JSON.stringify(["Sewa Zoom meeting", "Bantuan operator prioritas", "Virtual background custom", "Dukungan teknis prioritas", "Kapasitas 300 peserta"]),
      includedAddons: JSON.stringify(["OPERATOR", "VB"]), sortOrder: 3,
    },
    {
      name: "Custom", slug: "custom", basePrice: 300000, baseDurationHours: 2, extraHourPrice: 80000, maxParticipants: 500,
      description: "Paket disesuaikan kebutuhan konsumen (hubungi kami)",
      features: JSON.stringify(["Konfigurasi sesuai kebutuhan", "Konsultasi gratis", "Harga transparan"]), isCustom: true, sortOrder: 4,
    },
  ];
  for (const p of packages) {
    await prisma.zoomPackage.upsert({ where: { slug: p.slug }, update: p, create: p });
  }

  // ---- Layanan tambahan ----
  const addons = [
    { code: "OPERATOR", name: "Bantuan Operator Zoom", description: "Operator menjadi host/co-host, mengatur peserta dan meeting", price: 100000, sortOrder: 1 },
    { code: "VB", name: "Pembuatan Virtual Background", description: "Desain background profesional sesuai tema acara", price: 75000, sortOrder: 2 },
    { code: "DESIGN", name: "Desain Custom", description: "Desain khusus untuk kebutuhan branding acara", price: 150000, sortOrder: 3 },
    { code: "TECHNICAL", name: "Bantuan Teknis Tambahan", description: "Prioritas dukungan kendala teknis", price: 50000, sortOrder: 4 },
  ];
  for (const a of addons) {
    await prisma.addonService.upsert({ where: { code: a.code }, update: a, create: a });
  }

  // ---- Aturan ketersediaan (Senin-Minggu 08:00-21:00, istirahat 12:00-13:00) ----
  for (let dow = 0; dow <= 6; dow++) {
    const isOpen = dow !== 0; // Minggu tutup
    await prisma.availabilityRule.upsert({
      where: { dayOfWeek: dow },
      update: { isOpen, openTime: "08:00", closeTime: "21:00", breakStart: "12:00", breakEnd: "13:00" },
      create: { dayOfWeek: dow, isOpen, openTime: "08:00", closeTime: "21:00", breakStart: "12:00", breakEnd: "13:00" },
    });
  }

  // ---- Rekening bank ----
  const bankCount = await prisma.bankAccount.count();
  if (bankCount === 0) {
    await prisma.bankAccount.createMany({
      data: [
        { bankName: "BCA", accountNumber: "1234567890", accountHolder: "Zoom Rental Platform", instructions: "Transfer sesuai jumlah tagihan. Gunakan mobile banking dan simpan bukti transfer.", sortOrder: 1 },
        { bankName: "Mandiri", accountNumber: "9876543210", accountHolder: "Zoom Rental Platform", instructions: "Sertakan nomor booking pada berita transfer.", sortOrder: 2 },
        { bankName: "QRIS Zoom Rental", accountNumber: "QRIS-ALL", accountHolder: "QRIS (semua e-wallet & m-banking)", instructions: "Pindai QRIS dengan aplikasi pembayaran apa pun.", sortOrder: 3 },
      ],
    });
  }

  // ---- Kupon ----
  await prisma.coupon.upsert({
    where: { code: "WELCOME10" },
    update: {},
    create: { code: "WELCOME10", type: "PERCENT", value: 10, maxDiscount: 50000, usageLimit: 100, description: "Diskon 10% untuk pemesanan awal (maks Rp 50.000)" },
  });

  // ---- Akun Zoom utama ----
  const zoomCount = await prisma.zoomAccount.count();
  if (zoomCount === 0) {
    await prisma.zoomAccount.create({
      data: {
        name: "Zoom Rental Utama", email: "zoomrental.official@gmail.com",
        licenseInfo: "Zoom Licensed (demo)", capacityParticipants: 300, concurrencyLimit: 1,
        status: "ACTIVE", apiEnabled: false,
        notes: "Masukkan credentials Zoom Server-to-Server OAuth di halaman Akun Zoom untuk mengaktifkan pembuatan meeting otomatis. Tanpa itu, operator menggunakan mode manual.",
      },
    });
  }

  // ---- Pengaturan sistem (key utama) ----
  const DEFAULT_SETTINGS = require("./settings-default");
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.systemSetting.upsert({
      where: { key },
      update: {},
      create: { key, value: JSON.stringify(value) },
    });
  }

  console.log("Seed selesai!");
  console.log("  Superadmin : admin@zoomrental.id / Admin123!");
  console.log("  Operator   : operator@zoomrental.id / Operator123!");
  console.log("  Konsumen   : konsumen@zoomrental.id / Konsumen123!");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
