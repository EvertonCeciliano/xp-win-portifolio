import type { Metadata, Viewport } from "next";
import { introBoot } from "@/lib/crt-intro";
import "./globals.css";

export const metadata: Metadata = {
  title: "Computador CRT",
  description: "Monitor CRT num quarto à tarde, com o site rodando dentro da tela.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        {/* Intro Zoom: precisa rodar antes da primeira pintura (decide se a visita começa vendo o quarto inteiro) */}
        <script dangerouslySetInnerHTML={{ __html: introBoot() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
