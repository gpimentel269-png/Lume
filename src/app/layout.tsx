import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// Em produção (GitHub Pages) os assets vivem em /<repo>/ — ex.: /Lume/manifest.webmanifest
const BP = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#060A1E",
};

export const metadata: Metadata = {
  title: "LUME — Sua rotina acadêmica mais leve",
  description:
    "Plataforma inteligente de organização acadêmica para estudantes e professores do SENAI.",
  applicationName: "LUME",
  manifest: `${BP}/manifest.webmanifest`,
  icons: {
    icon: [
      { url: `${BP}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${BP}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${BP}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "LUME",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-[#060A1E] text-white antialiased">{children}</body>
    </html>
  );
}
