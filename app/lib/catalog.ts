// Shop categories. The catalog's own `category` field files 3D pen refill
// packs under "filament", so pens are also recognised by name.
export type ShopCat = "filament" | "printer" | "pen";

export const SHOP_CATS: { key: ShopCat; label: string; icon: string }[] = [
  { key: "filament", label: "Filaments", icon: "color-filter-outline" },
  { key: "printer", label: "3D Printers", icon: "print-outline" },
  { key: "pen", label: "3D Pens", icon: "brush-outline" },
];

export function shopCategory(p: { name: string; category?: string | null }): ShopCat | null {
  if (p.category === "pen" || /3d\s*pen/i.test(p.name)) return "pen";
  if (p.category === "printer") return "printer";
  if (p.category === "filament") return "filament";
  return null; // anything else stays out of the Shop
}

export function isShopCat(v: unknown): v is ShopCat {
  return v === "filament" || v === "printer" || v === "pen";
}
