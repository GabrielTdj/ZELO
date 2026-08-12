import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import CustomEffects from "@/components/CustomEffects";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://zelo.ai"),

  title: "Zelo.AI — Atendimento Automático no WhatsApp para Empresas",
  description: "Responda clientes no WhatsApp em menos de 10 segundos, 24h por dia. A IA qualifica leads e agenda reuniões automaticamente. Sem fidelidade.",

  openGraph: {
    title: "Zelo.AI — Atendimento Automático no WhatsApp para Empresas",
    description: "Responda clientes no WhatsApp em menos de 10 segundos, 24h por dia. A IA qualifica leads e agenda reuniões automaticamente. Sem fidelidade.",
    url: "https://zelo.ai",
    siteName: "Zelo.AI",
    locale: "pt_BR",
    type: "website",
    images: [
      {
        url: "/og-image.png?v=1",
        width: 1200,
        height: 630,
        alt: "Zelo.AI — Atendimento Automático no WhatsApp para Empresas",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Zelo.AI — Atendimento Automático no WhatsApp para Empresas",
    description: "Responda clientes no WhatsApp em menos de 10 segundos, 24h por dia. IA que qualifica e agenda reuniões.",
    images: ["/og-image.png?v=1"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" data-theme="light" suppressHydrationWarning data-scroll-behavior="smooth" className={`light ${inter.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}>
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
