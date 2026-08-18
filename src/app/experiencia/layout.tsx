import { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Experiência & Demonstração ao Vivo | Zelo.AI',
  description: 'Simulador em tempo real da qualificação de leads e automação de agendamentos no Google Calendar com inteligência artificial.',
  path: '/experiencia',
});

export default function ExperienciaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
