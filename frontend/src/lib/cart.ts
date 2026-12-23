import { useSyncExternalStore } from "react";
import type { Product } from "./types";

export type CartItem = { productId: string; name: string; price: number; quantity: number };

const KEY = "larasa-cart";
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

export function addToCart({ id, name, price, stock }: Product) {
  const current = items.find((i) => i.productId === id);
  if (!current) save([...items, { productId: id, name, price, quantity: 1 }]);
  else setQuantity(id, Math.min(current.quantity + 1, stock, 99));
}

export function setQuantity(productId: string, quantity: number) {
  save(
    quantity < 1
      ? items.filter((i) => i.productId !== productId)
      : items.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
  );
}

export const clearCart = () => save([]);