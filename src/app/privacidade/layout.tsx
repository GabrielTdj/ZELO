import { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Política de Privacidade & LGPD | Zelo.AI',
  description: 'Transparência e segurança no tratamento de dados pessoais conforme a Lei Geral de Proteção de Dados (LGPD) e GDPR no Zelo.AI.',
  path: '/privacidade',
});

export default function PrivacidadeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
