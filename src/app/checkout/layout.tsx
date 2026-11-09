import { Metadata } from 'next';
import { constructMetadata } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Assinatura & Checkout Seguro | Zelo.AI',
  description: 'Revise as condições do plano Zelo.AI antes de iniciar um pagamento processado pelo Mercado Pago.',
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
