import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Shell } from "@/components/client";

export default async function OperatorLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "CONSUMER") redirect("/app");
  if (user.role === "SUPERADMIN") redirect("/admin");

  const menu = [
    { label: "Dashboard", href: "/operator", icon: "home" },
    { label: "Pesanan Masuk", href: "/operator/pesanan", icon: "list" },
    { label: "Verifikasi Pembayaran", href: "/operator/verifikasi", icon: "verify" },
    { label: "Kalender Zoom", href: "/operator/kalender", icon: "calendar" },
    { label: "Manajemen Meeting", href: "/operator/meeting", icon: "video" },
    { label: "Tugas Operator", href: "/operator/tugas", icon: "clipboard" },
    { label: "Virtual Background", href: "/operator/virtual-background", icon: "image" },
    { label: "Konsumen", href: "/operator/konsumen", icon: "users" },
    { label: "Notifikasi", href: "/operator/notifikasi", icon: "bell" },
    { label: "Riwayat Pekerjaan", href: "/operator/riwayat", icon: "history" },
    { label: "Profil", href: "/operator/profil", icon: "user" },
  ];
  return (
    <Shell user={user} menu={menu} basePath="/operator" title="Dashboard Operator">
      {children}
    </Shell>
  );
}
