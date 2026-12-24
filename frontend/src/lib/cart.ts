import { useSyncExternalStore } from "react";
import type { Product, Variant } from "./types";

export type CartItem = {
  variantId: string;
  name: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  stock: number;
};

const KEY = "larasa-cart-v2";
const listeners = new Set<() => void>();

function load(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

let items = load();

function save(next: CartItem[]) {
  items = next;
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useCart = () => useSyncExternalStore(subscribe, () => items);

export function setQuantity(variantId: string, quantity: number) {
  save(
    quantity < 1
      ? items.filter((i) => i.variantId !== variantId)
      : items.map((i) =>
          i.variantId === variantId ? { ...i, quantity: Math.min(quantity, i.stock, 99) } : i,
        ),
  );
}

export function addToCart({ name, price }: Product, { id, size, color, stock }: Variant) {
  const current = items.find((i) => i.variantId === id);
  if (current) setQuantity(id, current.quantity + 1);
  else save([...items, { variantId: id, name, size, color, price, stock, quantity: 1 }]);
}

export const clearCart = () => save([]);