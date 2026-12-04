// Tiny global store (no extra deps) using useSyncExternalStore.
// Holds the cart, the GST toggle and the theme. Cart persists to AsyncStorage.
import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type CartLine = {
  id: string;
  name: string;
  image_url: string;
  price: number; // retail (GST-inclusive) unit price as stored in Supabase
  qty: number;
};

type State = {
  cart: CartLine[];
  gstOn: boolean;   // checkout: add 18% GST on top of the ex-GST subtotal
  theme: "light" | "dark";
};

let state: State = { cart: [], gstOn: true, theme: "light" };
const listeners = new Set<() => void>();

function emit() { listeners.forEach((l) => l()); }
function set(patch: Partial<State>) { state = { ...state, ...patch }; emit(); persist(); }

async function persist() {
  try {
    await AsyncStorage.multiSet([
      ["cart", JSON.stringify(state.cart)],
      ["gstOn", state.gstOn ? "1" : "0"],
      ["theme", state.theme],
    ]);
  } catch {}
}

export async function hydrate() {
  try {
    const pairs = await AsyncStorage.multiGet(["cart", "gstOn", "theme"]);
    const map = Object.fromEntries(pairs);
    state = {
      cart: map.cart ? JSON.parse(map.cart) : [],
      gstOn: map.gstOn !== "0",
      theme: map.theme === "dark" ? "dark" : "light",
    };
    emit();
  } catch {}
}

function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state), () => sel(state));
}

// ---- cart actions ----
export function addToCart(item: Omit<CartLine, "qty">, qty = 1) {
  const cart = state.cart.slice();
  const f = cart.find((c) => c.id === item.id);
  if (f) f.qty += qty;
  else cart.push({ ...item, qty });
  set({ cart: [...cart] });
}
export function setQty(id: string, delta: number) {
  const cart = state.cart
    .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
    .filter((c) => c.qty > 0);
  set({ cart });
}
export function removeLine(id: string) { set({ cart: state.cart.filter((c) => c.id !== id) }); }
export function clearCart() { set({ cart: [] }); }
export function toggleGst() { set({ gstOn: !state.gstOn }); }
export function toggleTheme() { set({ theme: state.theme === "dark" ? "light" : "dark" }); }

// ---- selectors / totals ----
import { GST_RATE } from "./supabase";
export function cartCount(s: State) { return s.cart.reduce((a, c) => a + c.qty, 0); }
/** subtotal shown ex-GST (retail prices are GST-inclusive, so divide back out) */
export function exSubtotal(s: State) {
  return s.cart.reduce((a, c) => a + (c.price / (1 + GST_RATE)) * c.qty, 0);
}
export function gstAmount(s: State) { return s.gstOn ? exSubtotal(s) * GST_RATE : 0; }
export function grandTotal(s: State, fee = 0) { return exSubtotal(s) + gstAmount(s) + fee; }
