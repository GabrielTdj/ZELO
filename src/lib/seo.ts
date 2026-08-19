import { Metadata } from 'next';
import { SupportedLocale } from './i18n';

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://zelo.ai';

export const SUPPORTED_LOCALES: SupportedLocale[] = [
  'pt-BR',
  'en-US',
  'es-ES',
  'es-MX',
  'es-CO',
  'es-AR',
];

/**
 * Maps supported locales to ISO OpenGraph locale tags
 */
export const OG_LOCALE_MAP: Record<SupportedLocale, string> = {
  'pt-BR': 'pt_BR',
  'en-US': 'en_US',
  'es-ES': 'es_ES',
  'es-MX': 'es_MX',
  'es-CO': 'es_CO',
  'es-AR': 'es_AR',
};

/**
 * Builds localized hreflang alternate links for all 6 supported locales
 */
export function buildLanguageAlternates(path: string = ''): Record<string, string> {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const alternates: Record<string, string> = {
    'x-default': `${APP_URL}${cleanPath}`,
  };

  SUPPORTED_LOCALES.forEach((loc) => {
    alternates[loc] = `${APP_URL}${cleanPath}${cleanPath.includes('?') ? '&' : '?'}lang=${loc}`;
  });

  return alternates;
}

/**
 * Helper to build rich Next.js Metadata objects with Canonical and Multi-locale hreflang
 */
export function constructMetadata({
  title = 'Zelo.AI — Motor de Growth & Atendimento Comercial com IA',
  description = 'Atenda leads de anúncios em <10 segundos no WhatsApp e Instagram DM 24/7. Qualificação inteligente e agendamentos automáticos no Google Calendar.',
  path = '',
  image = '/og-image.png?v=1',
  noIndex = false,
  locale = 'pt-BR',
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
  locale?: SupportedLocale;
} = {}): Metadata {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${APP_URL}${cleanPath}`;
  const fullImageUrl = image.startsWith('http') ? image : `${APP_URL}${image}`;

  return {
    metadataBase: new URL(APP_URL),
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: buildLanguageAlternates(cleanPath),
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Zelo.AI',
      locale: OG_LOCALE_MAP[locale] || 'pt_BR',
      type: 'website',
      images: [
        {
          url: fullImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [fullImageUrl],
      creator: '@zelo_ai',
    },
    icons: {
      icon: [
        { url: '/favicon.ico?v=2', sizes: 'any' },
        { url: '/icon.svg?v=2', type: 'image/svg+xml' },
        { url: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
        { url: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png' },
      ],
      apple: [
        { url: '/apple-icon.png?v=2', sizes: '180x180', type: 'image/png' },
      ],
      shortcut: '/favicon.ico?v=2',
    },
    manifest: '/manifest.json',
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
  };
}

/**
 * JSON-LD Schema.org Generators
 */

export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Zelo.AI',
    url: APP_URL,
    logo: `${APP_URL}/icon-512.png`,
    description: 'Motor de Growth, Atendimento Comercial e Qualificação de Leads com IA 24/7 para WhatsApp e Instagram DM.',
    sameAs: [
      'https://www.instagram.com/zelo.ai',
      'https://www.linkedin.com/company/zelo-ai',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      availableLanguage: ['Portuguese', 'English', 'Spanish'],
      email: 'contato@zelo.ai',
    },
  };
}

export function generateSoftwareApplicationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Zelo.AI',
    operatingSystem: 'All (Cloud SaaS)',
    applicationCategory: 'BusinessApplication',
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'BRL',
      lowPrice: '199.00',
      highPrice: '999.00',
      offerCount: '4',
    },
    description: 'Plataforma SaaS de automação comercial e inteligência artificial para WhatsApp e Instagram com agendamento no Google Calendar.',
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      reviewCount: '184',
      bestRating: '5',
      worstRating: '1',
    },
  };
}

export function generateWebSiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Zelo.AI',
    url: APP_URL,
    inLanguage: ['pt-BR', 'en-US', 'es-ES', 'es-MX', 'es-CO', 'es-AR'],
    potentialAction: {
      '@type': 'SearchAction',
      target: `${APP_URL}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function generateFaqSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${APP_URL}${item.url}`,
    })),
  };
}
