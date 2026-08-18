import { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Acessar Cockpit Comercial | Zelo.AI',
  description: 'Faça login no seu Cockpit Comercial para gerenciar qualificação autônoma de leads, agendamentos e automação de marketing.',
  path: '/login',
  noIndex: true,
});

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
