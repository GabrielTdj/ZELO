import { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Termos de Uso e Serviço | Zelo.AI',
  description: 'Conheça os termos de serviço, condições de licenciamento, regras de uso e garantias da plataforma Zelo.AI.',
  path: '/termos',
});

export default function TermosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
