import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import CustomEffects from "@/components/CustomEffects";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://zelo.ai"),

  title: "ZELO.AI — Automação Inteligente para PMEs",
  description: "Plataforma de automação com IA para pequenas e médias empresas. Agendamento via WhatsApp, geração de conteúdo visual e landing pages dinâmicas.",

  openGraph: {
    title: "ZELO.AI — Automação Inteligente para PMEs",
    description: "Plataforma de automação com IA para pequenas e médias empresas. Agendamento via WhatsApp, geração de conteúdo visual e landing pages dinâmicas.",
    url: "https://zelo.ai",
    siteName: "Zelo.AI",
    locale: "pt_BR",
    type: "website",
    images: [
      {
        url: "/og-image.png?v=1",
        width: 1200,
        height: 630,
        alt: "ZELO.AI — Automação Comercial e Atendimento no WhatsApp para PMEs",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "ZELO.AI — Automação Inteligente para PMEs",
    description: "Plataforma de automação com IA para pequenas e médias empresas.",
    images: ["/og-image.png?v=1"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" data-theme="light" suppressHydrationWarning data-scroll-behavior="smooth" className={`light ${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('zelo_theme');
                  if (stored === 'dark') {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                    document.documentElement.setAttribute('data-theme', 'dark');
                  } else {
                    document.documentElement.classList.add('light');
                    document.documentElement.classList.remove('dark');
                    document.documentElement.setAttribute('data-theme', 'light');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <CustomEffects />
        {children}
      </body>
    </html>
  );
}
