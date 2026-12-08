import { db } from "./db";

export const DEFAULT_SETTINGS = {
  appName: "Zoom Rental Platform",
  appTagline: "Sewa Zoom Meeting profesional untuk acara Anda",
  logoUrl: "/icons/icon-192.png",
  faviconUrl: "/icons/icon-192.png",
  themeColor: "#274de7",
  companyInfo: "Zoom Rental Platform — Penyedia layanan sewa Zoom Meeting",
  address: "Jl. Contoh No. 123, Jakarta, Indonesia",
  email: "support@zoomrental.id",
  whatsapp: "6281234567890",
  operationalHours: "08:00 - 21:00",
  operationalDays: "Senin - Sabtu",
  cancellationPolicy:
    "Pembatalan dapat diajukan hingga 24 jam sebelum jadwal. Pembayaran yang telah terverifikasi akan dikembalikan sesuai kebijakan refund.",
  terms: "Dengan menggunakan layanan ini, Anda menyetujui ketentuan penggunaan, kebijakan pembayaran, dan kebijakan pembatalan yang berlaku.",
  privacy: "Kami menjaga keamanan data pribadi Anda dan hanya menggunakannya untuk keperluan operasional layanan.",
  paymentInstructions: "Lakukan transfer sesuai jumlah tagihan, lalu unggah bukti transfer pada halaman pesanan.",
  reservationTimeoutMinutes: 60,
  bufferMinutes: 15,
  minDurationHours: 1,
  maxDurationHours: 8,
  dailyBookingLimit: 6,
  minBookingAheadHours: 2,
  whatsappTemplateBooking: "Halo {{nama}}, pesanan {{booking}} untuk acara {{acara}} berhasil dibuat. Total: {{total}}.",
  whatsappTemplateApproved: "Halo {{nama}}, pesanan {{booking}} telah disetujui. Link Zoom tersedia di dashboard Anda.",
  emailTemplateBooking: "Terima kasih, {{nama}}. Pesanan {{booking}} telah dibuat.",
};

export async function getSettings() {
  const rows = await db.systemSetting.findMany();
  const map = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    try {
      map[r.key] = JSON.parse(r.value);
    } catch {
      map[r.key] = r.value;
    }
  }
  return map;
}

export async function getSetting(key, fallback = null) {
  const row = await db.systemSetting.findUnique({ where: { key } });
  if (!row) return key in DEFAULT_SETTINGS ? DEFAULT_SETTINGS[key] : fallback;
  try { return JSON.parse(row.value); } catch { return row.value; }
}

export async function setSetting(key, value) {
  await db.systemSetting.upsert({
    where: { key },
    create: { key, value: JSON.stringify(value) },
    update: { value: JSON.stringify(value) },
  });
}
