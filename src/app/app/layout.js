import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { Shell } from "@/components/client";

export default async function ConsumerLayout({ children }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "OPERATOR") redirect("/operator");
  if (user.role === "SUPERADMIN") redirect("/admin");

  const menu = [
    { label: "Beranda", href: "/app", icon: "home" },
    { label: "Buat Pemesanan", href: "/app/pesan", icon: "plus" },
    { label: "Paket Layanan", href: "/app/paket", icon: "box" },
    { label: "Kalender", href: "/app/kalender", icon: "calendar" },
    { label: "Pesanan Saya", href: "/app/pesanan", icon: "list" },
    { label: "Pembayaran", href: "/app/pembayaran", icon: "wallet" },
    { label: "Link Zoom", href: "/app/zoom", icon: "video" },
    { label: "Virtual Background", href: "/app/virtual-background", icon: "image" },
    { label: "Notifikasi", href: "/app/notifikasi", icon: "bell" },
    { label: "Profil", href: "/app/profil", icon: "user" },
    { label: "Bantuan", href: "/app/bantuan", icon: "help" },
  ];
  return (
    <Shell user={user} menu={menu} basePath="/app" title="Dashboard Konsumen">
      {children}
    </Shell>
  );
}
