// Where each catalog item belongs in the app.
// The website files many filaments under ranges like "Premium HS PLA+" or
// "PETG Clear Series", and 3D pen refill packs under filaments, so items are
// sorted by their stored category and, where that's missing, by name.
export type ShopCat = "filament" | "printer" | "pen";
export type ItemKind = ShopCat | "model";

export const SHOP_CATS: { key: ShopCat; label: string; icon: string }[] = [
  { key: "filament", label: "Filaments", icon: "color-filter-outline" },
  { key: "printer", label: "3D Printers", icon: "print-outline" },
  { key: "pen", label: "3D Pens", icon: "brush-outline" },
];

const MODEL_RE = /printable models|stl files|printer files|papercraft|3d models/i;
const PEN_RE = /3d\s*pen/i;
const PRINTER_RE = /\b(printer|ender|halot|creality|washing and curing)\b/i;
const FILAMENT_RE = /\b(pla\+?|rpla|petg|abs\+?|tpu|asa|hips|nylon|resin)\b|1\.75\s*mm/i;

export function itemKind(p: { name: string; category?: string | null }): ItemKind | null {
  const name = p.name ?? "";
  if (p.category === "model" || MODEL_RE.test(name)) return "model";
  if (p.category === "pen" || PEN_RE.test(name)) return "pen";
  if (p.category === "printer") return "printer";
  if (p.category === "filament" || FILAMENT_RE.test(name)) return "filament";
  if (PRINTER_RE.test(name)) return "printer";
  return null;
}

/** Shop category for an item, or null when it doesn't belong in the Shop. */
export function shopCategory(p: { name: string; category?: string | null }): ShopCat | null {
  const k = itemKind(p);
  return k === "model" ? null : k;
}

export function isShopCat(v: unknown): v is ShopCat {
  return v === "filament" || v === "printer" || v === "pen";
}

// NFIL3D's own printers lead the 3D Printers category, in this order.
const PINNED_PRINTERS = [/^n1\b/i, /^n2\b/i, /^mini[- ]?n\b/i];

/** Sort rank within a Shop category: pinned products first, then the rest A–Z. */
export function pinRank(p: { name: string; category?: string | null }): number {
  if (shopCategory(p) !== "printer") return PINNED_PRINTERS.length;
  const i = PINNED_PRINTERS.findIndex((re) => re.test(p.name.trim()));
  return i === -1 ? PINNED_PRINTERS.length : i;
}
