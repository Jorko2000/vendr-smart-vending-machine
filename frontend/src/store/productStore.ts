import { create } from 'zustand';
import type { Product } from '../types';

type ProductStore = {
  products: Product[];
  loaded: boolean;
  setProducts: (products: Product[]) => void;
  addProduct: (product: Product) => void;
  updateProduct: (product: Product) => void;
  removeProduct: (id: string) => void;
  decrementStock: (id: string) => void;
};

/** Product CRUD intentionally lives only in this browser-side application store. */
export const useProductStore = create<ProductStore>((set) => ({
  products: [],
  loaded: false,
  setProducts: (products) => set({ products, loaded: true }),
  addProduct: (product) => set((state) => ({ products: [...state.products, product] })),
  updateProduct: (product) => set((state) => ({
    products: state.products.map((item) => item.id === product.id ? product : item),
  })),
  removeProduct: (id) => set((state) => ({ products: state.products.filter((item) => item.id !== id) })),
  decrementStock: (id) => set((state) => ({
    products: state.products.map((item) => item.id === id
      ? { ...item, stock: Math.max(0, item.stock - 1) }
      : item),
  })),
}));
