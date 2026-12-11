// Tiny global store (no extra deps) using useSyncExternalStore.
// Holds the cart, the GST toggle and the theme. Cart persists to AsyncStorage.
import { useSyncExternalStore } from "react";
import { Appearance, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

function getSystemTheme(): "light" | "dark" {
  if (Platform.OS === "web" && typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return Appearance.getColorScheme() === "dark" ? "dark" : "light";
}

export type CartLine = {
  id: string;
  name: string;
  image_url: string;
  price: number; // retail (GST-inclusive) unit price as stored in Supabase
  qty: number;
};

export type Address = { name: string; line: string; phone: string };
/** Name and photo shown on Profile. The photo is kept on this device. */
export type ProfileInfo = { name: string; photo: string | null };
export type Prefs = { followSystem: boolean; orderUpdates: boolean; offers: boolean; newModels: boolean };
const DEFAULT_PREFS: Prefs = { followSystem: true, orderUpdates: true, offers: true, newModels: false };

type State = {
  cart: CartLine[];
  gstOn: boolean;   // checkout: add 18% GST on top of the ex-GST subtotal
  theme: "light" | "dark";
  savedP: string[]; // wishlisted product ids
  address: Address;
  profile: ProfileInfo;
  prefs: Prefs;
  coins: number;
};

const DEFAULT_ADDRESS: Address = {
  name: "Suraj Rewadia",
  line: "Flat 302, Shivalik Residency, Satellite, Ahmedabad 380015",
  phone: "+91 98250 00210",
};

let state: State = {
  cart: [], gstOn: true, theme: getSystemTheme(), savedP: [], address: DEFAULT_ADDRESS,
  profile: { name: "", photo: null }, prefs: DEFAULT_PREFS, coins: 1350,
};
let listeningSystem = false;
const listeners = new Set<() => void>();

function emit() { listeners.forEach((l) => l()); }
function set(patch: Partial<State>) { state = { ...state, ...patch }; emit(); persist(); }

async function persist() {
  try {
    await AsyncStorage.multiSet([
      ["cart", JSON.stringify(state.cart)],
      ["gstOn", state.gstOn ? "1" : "0"],
      ["theme", state.theme],
      ["savedP", JSON.stringify(state.savedP)],
      ["address", JSON.stringify(state.address)],
      ["profile", JSON.stringify(state.profile)],
      ["prefs", JSON.stringify(state.prefs)],
      ["coins", String(state.coins)],
    ]);
  } catch {}
}

export async function hydrate() {
  try {
    const pairs = await AsyncStorage.multiGet(["cart", "gstOn", "theme", "savedP", "address", "profile", "prefs", "coins"]);
    const map = Object.fromEntries(pairs);
    const prefs: Prefs = { ...DEFAULT_PREFS, ...(map.prefs ? JSON.parse(map.prefs) : {}) };
    // Match the phone's appearance unless the user turned that off in Settings.
    const sys = getSystemTheme();
    state = {
      cart: map.cart ? JSON.parse(map.cart) : [],
      gstOn: map.gstOn !== "0",
      theme: prefs.followSystem ? sys : map.theme === "dark" ? "dark" : "light",
      savedP: map.savedP ? JSON.parse(map.savedP) : [],
      address: map.address ? JSON.parse(map.address) : DEFAULT_ADDRESS,
      profile: map.profile ? { name: "", photo: null, ...JSON.parse(map.profile) } : { name: "", photo: null },
      prefs,
      coins: map.coins ? Math.max(0, Number(map.coins) || 1350) : 1350,
    };
    emit();
    // Keep following the phone/browser system setting while the app is open.
    if (!listeningSystem) {
      listeningSystem = true;
      Appearance.addChangeListener(({ colorScheme }) => {
        if (state.prefs.followSystem) set({ theme: colorScheme === "dark" ? "dark" : "light" });
      });
      if (Platform.OS === "web" && typeof window !== "undefined" && typeof window.matchMedia === "function") {
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        mq.addEventListener?.("change", (e) => {
          if (state.prefs.followSystem) set({ theme: e.matches ? "dark" : "light" });
        });
      }
    }
  } catch {}
}

function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state), () => sel(state));
}

let lastToast: { name: string; at: number } | null = null;
const toastListeners = new Set<() => void>();
export function subscribeCartToast(l: () => void) {
  toastListeners.add(l);
  return () => toastListeners.delete(l);
}
export function getLastCartToast() { return lastToast; }

// ---- cart actions ----
export function addToCart(item: Omit<CartLine, "qty">, qty = 1) {
  const cart = state.cart.slice();
  const f = cart.find((c) => c.id === item.id);
  if (f) f.qty += qty;
  else cart.push({ ...item, qty });
  lastToast = { name: item.name, at: Date.now() };
  toastListeners.forEach((l) => l());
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
export function setAddress(a: Address) { set({ address: a }); }
// Choosing a theme by hand stops following the system appearance.
export function toggleTheme() {
  set({ theme: state.theme === "dark" ? "light" : "dark", prefs: { ...state.prefs, followSystem: false } });
}
export function setFollowSystem(on: boolean) {
  const sys = getSystemTheme();
  set({ prefs: { ...state.prefs, followSystem: on }, ...(on ? { theme: sys } : {}) });
}
export function setPref(key: Exclude<keyof Prefs, "followSystem">, on: boolean) {
  set({ prefs: { ...state.prefs, [key]: on } });
}
export function setProfile(p: Partial<ProfileInfo>) { set({ profile: { ...state.profile, ...p } }); }
export function addCoins(delta: number) { set({ coins: Math.max(0, state.coins + delta) }); }
export function clearSaved() { set({ savedP: [] }); }
export function isSaved(id: string) { return state.savedP.includes(id); }
export function toggleSaveP(id: string) {
  set({ savedP: state.savedP.includes(id) ? state.savedP.filter((x) => x !== id) : [...state.savedP, id] });
}

// ---- selectors / totals ----
import { GST_RATE } from "./supabase";
export function cartCount(s: State) { return s.cart.reduce((a, c) => a + c.qty, 0); }
/** subtotal shown ex-GST (retail prices are GST-inclusive, so divide back out) */
export function exSubtotal(s: State) {
  return s.cart.reduce((a, c) => a + (c.price / (1 + GST_RATE)) * c.qty, 0);
}
export function gstAmount(s: State) { return s.gstOn ? exSubtotal(s) * GST_RATE : 0; }
export function grandTotal(s: State, fee = 0) { return exSubtotal(s) + gstAmount(s) + fee; }
