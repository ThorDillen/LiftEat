import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";

const archivo = Archivo({ subsets: ["latin"], weight: ["400", "600", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Lift & Eet",
  description: "Je krachttraining en je voeding in één app.",
  appleWebApp: { capable: true, title: "Lift & Eet", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d0f11",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body className={archivo.className}>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
