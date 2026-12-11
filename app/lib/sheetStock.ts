// Live filament stock from the daily stock sheet, served by the web worker
// (worker/index.js -> /api/stock). The sheet is the source of truth for every
// product it lists, so these numbers override Supabase/WooCommerce stock.
import { Platform } from "react-native";

const ORIGIN = "https://nfil3d-app.graphics-nahata.workers.dev";
// On the deployed site use same-origin; native apps and local dev hit the live worker.
const ENDPOINT =
  Platform.OS === "web" && typeof location !== "undefined" && location.origin === ORIGIN
    ? "/api/stock"
    : `${ORIGIN}/api/stock`;

const TTL_MS = 2 * 60_000;

let sheet: Record<string, number> = {};
let at = 0;
let inflight: Promise<Record<string, number>> | null = null;

/** Sheet quantity for a product, or undefined if the sheet doesn't list it. */
export function sheetQty(productId: string): number | undefined {
  return sheet[productId];
}

/** Fetches sheet stock (cached ~2 min). Never throws: falls back to the last good copy. */
export function fetchSheetStock(force = false): Promise<Record<string, number>> {
  if (!force && at && Date.now() - at < TTL_MS) return Promise.resolve(sheet);
  if (!inflight) {
    inflight = (async () => {
      try {
        const res = await fetch(ENDPOINT);
        if (res.ok) {
          const j = await res.json();
          if (j && typeof j.stock === "object") {
            sheet = j.stock;
            at = Date.now();
          }
        }
      } catch {}
      inflight = null;
      return sheet;
    })();
  }
  return inflight;
}

/** Returns a copy of `stock` with sheet quantities applied on top. */
export function withSheetStock(stock: Record<string, number>): Record<string, number> {
  return { ...stock, ...sheet };
}
