import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { MobileBottomNav } from "@/components/nav/MobileBottomNav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Teste de Integração Sportmonks",
  description: "Aplicação de teste para validar a integração com a Sportmonks Football API 3.0",
};

// Estágio 7: viewport explícito para garantir escala correta em qualquer
// celular/tablet (sem zoom forçado) e para permitir que os componentes
// usem `env(safe-area-inset-*)` (ex: barra de navegação inferior acima da
// área de gestos do iOS) via `viewportFit: "cover"`.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/*
        `pb-16` reserva espaço para a MobileBottomNav (56px de altura + área
        segura) só em telas <768px, para o conteúdo nunca ficar escondido
        atrás da barra fixa; `md:pb-0` remove esse espaço no desktop, onde a
        barra nem é renderizada visualmente (`md:hidden` dentro do próprio
        componente).
      */}
      <body className="min-h-full flex flex-col pb-16 md:pb-0">
        {children}
        <MobileBottomNav />
      </body>
    </html>
  );
}
