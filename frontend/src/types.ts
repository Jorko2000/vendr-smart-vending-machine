export type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  priceCents: number;
  stock: number;
  emoji: string;
  accent: string;
};

export type CoinAmount = { coinCents: number; label: string; count: number };

export type MachineState = {
  balanceCents: number;
  maxCreditCents: number;
  reserveValueCents: number;
  acceptedCoinCents: number[];
  escrowCoins: CoinAmount[];
  reserveCoins: CoinAmount[];
  completedTransactions: number;
};

export type CoinOperation = { message: string; coins: CoinAmount[]; machine: MachineState };

export type PurchaseReceipt = {
  transactionId: string;
  productId: string;
  productName: string;
  priceCents: number;
  paidCents: number;
  changeCents: number;
  dispensedChange: CoinAmount[];
  purchasedAt: string;
  machine: MachineState;
};


declare global {
  interface Window {
    VENDR_CONFIG?: { adminAppUrl?: string };
  }
}
