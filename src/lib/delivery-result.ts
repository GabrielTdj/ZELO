export type DeliveryStatus = 'simulated' | 'delivered' | 'failed';

export type DeliveryResult =
  | { status: 'simulated'; provider: string; detail?: string }
  | { status: 'delivered'; provider: string; providerMessageId?: string }
  | { status: 'failed'; provider: string; error: string; reason?: 'INSTANCE_DISCONNECTED' | string };

export function isDelivered(result: DeliveryResult): result is Extract<DeliveryResult, { status: 'delivered' }> {
  return result.status === 'delivered';
}
