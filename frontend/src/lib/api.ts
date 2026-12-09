import type { CoinOperation, MachineState, Product, PurchaseReceipt } from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body?.message ?? `Request failed (${response.status})`;
    throw new Error(message);
  }
  return body as T;
}

export const api = {
  products: () => request<Product[]>('/products'),
  machineState: () => request<MachineState>('/machine/state'),
  insertCoin: (coinCents: number) => request<CoinOperation>('/machine/coins', {
    method: 'POST', body: JSON.stringify({ coinCents }),
  }),
  purchase: (product: Product) => request<PurchaseReceipt>('/machine/purchase', {
    method: 'POST', body: JSON.stringify({
      productId: product.id, productName: product.name, priceCents: product.priceCents,
    }),
  }),
  reset: () => request<CoinOperation>('/machine/reset', { method: 'POST' }),
};

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}
