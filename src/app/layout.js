import "./globals.css";
import { ToastProvider } from "@/components/ui";

export const metadata = {
  title: "Zoom Rental Platform — Sewa Zoom Meeting Profesional",
  description:
    "Platform penyewaan layanan Zoom Meeting online: pilih paket, jadwal, durasi, peserta, dan layanan tambahan operator serta virtual background.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Zoom Rental" },
  themeColor: "#274de7",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#274de7",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
