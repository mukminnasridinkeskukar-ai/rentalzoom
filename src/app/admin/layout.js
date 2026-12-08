import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Shell } from "@/components/client";

export default async function AdminLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPERADMIN") redirect(user.role === "OPERATOR" ? "/operator" : "/app");

  const menu = [
    { label: "Dashboard Utama", href: "/admin", icon: "home" },
    { label: "Manajemen Konsumen", href: "/admin/pengguna", icon: "users" },
    { label: "Manajemen Operator", href: "/admin/hak-akses", icon: "shield" },
    { label: "Manajemen Paket", href: "/admin/paket", icon: "box" },
    { label: "Pengaturan Harga", href: "/admin/harga", icon: "money" },
    { label: "Manajemen Booking", href: "/admin/booking", icon: "list" },
    { label: "Kalender Zoom", href: "/admin/kalender", icon: "calendar" },
    { label: "Akun Zoom", href: "/admin/zoom", icon: "video" },
    { label: "Manajemen Pembayaran", href: "/admin/pembayaran", icon: "wallet" },
    { label: "Rekening Bank", href: "/admin/rekening", icon: "bank" },
    { label: "Virtual Background", href: "/admin/virtual-background", icon: "image" },
    { label: "Laporan", href: "/admin/laporan", icon: "chart" },
    { label: "Notifikasi", href: "/admin/notifikasi", icon: "bell" },
    { label: "Pengaturan Sistem", href: "/admin/pengaturan", icon: "settings" },
    { label: "Activity Log", href: "/admin/activity-log", icon: "history" },
    { label: "Backup Data", href: "/admin/backup", icon: "database" },
  ];
  return (
    <Shell user={user} menu={menu} basePath="/admin" title="Dashboard Superadmin">
      {children}
    </Shell>
  );
}
