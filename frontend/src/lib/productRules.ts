import type { Product } from '../types';

export type ProductDraft = {
  name: string;
  sku: string;
  description: string;
  category: string;
  price: string;
  stock: string;
  emoji: string;
};

export function validateProductDraft(draft: ProductDraft, products: Product[], editingId?: string): string | null {
  if (!draft.name.trim() || !draft.sku.trim() || !draft.description.trim()) return 'Complete the name, SKU and description.';
  const price = Number(draft.price.replace(',', '.'));
  if (!Number.isFinite(price) || price <= 0 || !/^\d+(\.\d{1,2})?$/.test(draft.price.replace(',', '.'))) {
    return 'Enter a valid price with up to two decimal places.';
  }
  const cents = Math.round(price * 100);
  if (products.some((product) => product.id !== editingId && product.priceCents === cents)) {
    return 'Every product type must have a different price.';
  }
  const stock = Number(draft.stock);
  if (!Number.isInteger(stock) || stock < 0 || stock > 15) return 'Stock must be a whole number between 0 and 15.';
  if (!draft.category.trim()) return 'Choose a category.';
  return null;
}
