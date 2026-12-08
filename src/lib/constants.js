// ---- Konstanta status & format ----
export const BOOKING_STATUS = {
  PENDING_PAYMENT: { label: "Menunggu Pembayaran", color: "amber" },
  PENDING_APPROVAL: { label: "Menunggu Persetujuan", color: "orange" },
  APPROVED: { label: "Disetujui", color: "blue" },
  ONGOING: { label: "Sedang Berlangsung", color: "violet" },
  COMPLETED: { label: "Selesai", color: "green" },
  REJECTED: { label: "Ditolak", color: "red" },
  CANCELLED: { label: "Dibatalkan", color: "gray" },
  EXPIRED: { label: "Kedaluwarsa", color: "gray" },
};

export const PAYMENT_STATUS = {
  PENDING: { label: "Belum Dibayar", color: "gray" },
  PENDING_VERIFICATION: { label: "Menunggu Verifikasi", color: "amber" },
  SUCCESS: { label: "Berhasil", color: "green" },
  REJECTED: { label: "Ditolak", color: "red" },
  EXPIRED: { label: "Kedaluwarsa", color: "gray" },
  REFUNDED: { label: "Dikembalikan", color: "violet" },
};

export const VB_STATUS = {
  REQUESTED: { label: "Permintaan Baru", color: "amber" },
  IN_PROGRESS: { label: "Dikerjakan", color: "blue" },
  REVIEW: { label: "Menunggu Review", color: "orange" },
  COMPLETED: { label: "Selesai", color: "green" },
  REVISION: { label: "Revisi", color: "violet" },
  REJECTED: { label: "Ditolak", color: "red" },
};

export const TASK_STATUS = {
  ASSIGNED: { label: "Ditugaskan", color: "amber" },
  IN_PROGRESS: { label: "Dikerjakan", color: "blue" },
  DONE: { label: "Selesai", color: "green" },
  CANCELLED: { label: "Batal", color: "gray" },
};

export const TASK_TYPE = {
  HOST: "Host Zoom",
  COHOST: "Co-Host Zoom",
  TECHNICAL: "Bantuan Teknis",
  VIRTUAL_BACKGROUND: "Virtual Background",
};

export function formatRupiah(n) {
  if (n == null || isNaN(n)) return "Rp 0";
  return "Rp " + Number(n).toLocaleString("id-ID");
}

export function formatDate(d) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d + (d.length === 10 ? "T00:00:00" : "")) : d;
  return date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function formatDateTime(d) {
  if (!d) return "-";
  const date = new Date(d);
  return date.toLocaleString("id-ID", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function minutesToHHmm(m) {
  const h = Math.floor(m / 60), mm = Math.round(m % 60);
  return String(h).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
}

export function hhmmToMinutes(s) {
  if (!s) return 0;
  const [h, m] = s.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function todayStr() {
  const d = new Date();
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function statusMeta(map, code) {
  return (map && map[code]) || { label: code, color: "gray" };
}

export function genNumber(prefix) {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${ymd}-${rand}`;
}

export const COLORS = {
  available: "#e2f0ea", open: "#dbeafe", pending_payment: "#fde68a",
  pending_approval: "#fdba74", approved: "#93c5fd", ongoing: "#c4b5fd",
  completed: "#86efac", cancelled: "#d4d4d8", rejected: "#fca5a5", maintenance: "#e5e7eb",
};
