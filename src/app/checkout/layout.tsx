import { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Assinatura & Checkout Seguro | Zelo.AI',
  description: 'Escolha seu plano Zelo.AI e ative qualificação por IA 24/7 com garantia de 7 dias e integração Mercado Pago.',
  path: '/checkout',
  noIndex: true,
});

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
