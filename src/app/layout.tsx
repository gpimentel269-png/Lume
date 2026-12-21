import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "LUME — Sua rotina acadêmica mais leve",
  description: "Plataforma inteligente de organização acadêmica para estudantes e professores do SENAI.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="bg-[#060A1E] text-white antialiased">{children}</body>
    </html>
  );
}
