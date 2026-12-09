import { describe, expect, it } from 'vitest';
import { validateProductDraft, type ProductDraft } from './productRules';
import type { Product } from '../types';

const products: Product[] = [{
  id: 'espresso', sku: 'CAF-001', name: 'Espresso', description: 'Coffee', category: 'Coffee',
  priceCents: 120, stock: 5, emoji: '☕', accent: 'amber',
}];
const draft: ProductDraft = {
  name: 'Tea', sku: 'TEA-001', description: 'Fresh tea', category: 'Tea', price: '1.50', stock: '15', emoji: '🍵',
};

describe('product form rules', () => {
  it('accepts a valid product at the inventory ceiling', () => {
    expect(validateProductDraft(draft, products)).toBeNull();
  });
  it('rejects duplicate prices across product types', () => {
    expect(validateProductDraft({ ...draft, price: '1.20' }, products)).toContain('different price');
  });
  it('rejects inventory above 15 units', () => {
    expect(validateProductDraft({ ...draft, stock: '16' }, products)).toContain('between 0 and 15');
  });
  it('allows a product to retain its own price while editing', () => {
    expect(validateProductDraft({ ...draft, price: '1.20' }, products, 'espresso')).toBeNull();
  });
});
