import { test, expect } from '@playwright/test';
import { 
  constructMetadata, 
  generateOrganizationSchema, 
  generateSoftwareApplicationSchema, 
  generateWebSiteSchema, 
  generateFaqSchema, 
  generateBreadcrumbSchema,
  SUPPORTED_LOCALES,
  APP_URL
} from '@/lib/seo';

test.describe('Zelo.AI SEO & Metadata Architecture', () => {
  test('1. constructMetadata: deve gerar canônicos e alternate hreflangs para todos os 6 locales suportados', () => {
    const meta = constructMetadata({
      title: 'Teste de Título',
      description: 'Teste de Descrição',
      path: '/experiencia',
    });

    expect(meta.title).toBe('Teste de Título');
    expect(meta.description).toBe('Teste de Descrição');
    
    // Alternates
    expect(meta.alternates?.canonical).toBe(`${APP_URL}/experiencia`);
    expect(meta.alternates?.languages).toBeDefined();
    
    const languages = meta.alternates?.languages as Record<string, string>;
    expect(languages['x-default']).toBe(`${APP_URL}/experiencia`);
    
    SUPPORTED_LOCALES.forEach((loc: string) => {
      expect(languages[loc]).toBe(`${APP_URL}/experiencia?lang=${loc}`);
    });
  });

  test('2. constructMetadata: deve suportar páginas noIndex (ex: /login, /checkout)', () => {
    const meta = constructMetadata({
      title: 'Login Seguro',
      path: '/login',
      noIndex: true,
    });

    expect(meta.robots).toEqual({
      index: false,
      follow: false,
    });
  });

  test('3. generateOrganizationSchema: deve gerar Schema.org de Organization válido com sameAs e logos', () => {
    const schema = generateOrganizationSchema();
    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('Organization');
    expect(schema.name).toBe('Zelo.AI');
    expect(schema.url).toBe(APP_URL);
    expect(schema.sameAs).toContain('https://www.instagram.com/zelo.ai');
  });

  test('4. generateSoftwareApplicationSchema: deve gerar Schema.org de SaaS com notas e agregação de ofertas', () => {
    const schema = generateSoftwareApplicationSchema();
    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('SoftwareApplication');
    expect(schema.applicationCategory).toBe('BusinessApplication');
    expect(schema.aggregateRating?.ratingValue).toBe('4.9');
    expect(schema.offers?.priceCurrency).toBe('BRL');
  });

  test('5. generateFaqSchema: deve gerar FAQPage estruturado conforme padrão do Google Rich Snippets', () => {
    const schema = generateFaqSchema([
      { question: 'Como funciona?', answer: 'Funciona via IA 24/7.' },
      { question: 'Tem fidelidade?', answer: 'Não, sem contrato de fidelidade.' }
    ]);

    expect(schema['@context']).toBe('https://schema.org');
    expect(schema['@type']).toBe('FAQPage');
    expect(schema.mainEntity).toHaveLength(2);
    expect(schema.mainEntity[0].name).toBe('Como funciona?');
    expect(schema.mainEntity[0].acceptedAnswer.text).toBe('Funciona via IA 24/7.');
  });

  test('6. generateBreadcrumbSchema: deve estruturar trilha de navegação com posições ordenadas', () => {
    const breadcrumbs = generateBreadcrumbSchema([
      { name: 'Início', url: '/' },
      { name: 'Experiência', url: '/experiencia' }
    ]);

    expect(breadcrumbs['@context']).toBe('https://schema.org');
    expect(breadcrumbs['@type']).toBe('BreadcrumbList');
    expect(breadcrumbs.itemListElement).toHaveLength(2);
    expect(breadcrumbs.itemListElement[0].position).toBe(1);
    expect(breadcrumbs.itemListElement[1].position).toBe(2);
    expect(breadcrumbs.itemListElement[1].item).toBe(`${APP_URL}/experiencia`);
  });
});
