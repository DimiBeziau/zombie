import type { Metadata, Viewport } from "next";
import { Bebas_Neue } from "next/font/google";
import "./globals.css";

const display = Bebas_Neue({ weight: "400", subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: { default: "Zombie", template: "%s · Zombie" },
  description: "Note tes parties Call of Duty Zombies et suis tes statistiques.",
  applicationName: "Zombie",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Zombie", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#070807",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={display.variable}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
