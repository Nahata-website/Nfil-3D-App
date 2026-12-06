import { useEffect, useState } from "react";
import type { Product } from "../components/ProductCard";
import { supabase } from "./supabase";

export const STORE_URL = "https://nfil3d.com/";
export const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "filament", label: "Filaments" },
  { id: "printer", label: "3D Printers" },
  { id: "pen", label: "3D Pens & Refills" },
  { id: "other", label: "Accessories & More" },
] as const;

export type Category = typeof CATEGORIES[number]["id"];
export type CatalogProduct = Product & { category: string | null };

export function normalizeCategory(value: unknown): Category {
  return CATEGORIES.find(({ id }) => id === value)?.id ?? "all";
}

export function productCategory(product: CatalogProduct): Exclude<Category, "all"> {
  // Woo's existing sync can classify 3D pen refills as "filament".
  if (product.category === "pen" || product.category === "refill" ||
      (product.category === "filament" && /\b3d[\s-]+pens?\b/i.test(product.name))) return "pen";
  if (product.category === "filament" || product.category === "printer") return product.category;
  return "other";
}

export function selectProducts(products: CatalogProduct[], category: Category, material: string, query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return products.filter((product) => {
    const group = productCategory(product);
    const haystack = [product.name, product.material, CATEGORIES.find(({ id }) => id === group)?.label]
      .filter(Boolean).join(" ").toLowerCase();
    return (category === "all" || group === category) &&
      (category !== "filament" || material === "All" || product.material === material) &&
      terms.every((term) => haystack.includes(term));
  });
}

export function useCatalog() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const changed = new Map<string, number | undefined>();
    setError(false);
    setLoading(true);

    void (async () => {
      try {
        const [p, s] = await Promise.all([
          supabase.from("products").select("id,name,material,price,regular_price,image_url,category")
            .order("name").abortSignal(controller.signal),
          supabase.from("stock").select("product_id,quantity").abortSignal(controller.signal),
        ]);
        if (!active) return;
        if (p.error) { setError(true); return; }
        setProducts((p.data ?? []) as CatalogProduct[]);
        const next: Record<string, number> = Object.fromEntries((s.data ?? []).map(
          (row: { product_id: string; quantity: number }) => [row.product_id, row.quantity]
        ));
        for (const [id, qty] of changed) {
          if (qty === undefined) delete next[id]; else next[id] = qty;
        }
        setStock(next);
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();

    // Separate channel instances for Home and Shop, which can be mounted together.
    const ch = supabase.channel("catalog-" + Math.random().toString(36).slice(2))
      .on("postgres_changes", { event: "*", schema: "public", table: "stock" }, (event) => {
        if (!active) return;
        const row = event.eventType === "DELETE" ? event.old : event.new;
        if (!("product_id" in row) || typeof row.product_id !== "string") return;
        const id = row.product_id;
        const qty = "quantity" in row && typeof row.quantity === "number" ? row.quantity : undefined;
        changed.set(id, qty);
        setStock((previous) => {
          const next = { ...previous };
          if (qty === undefined) delete next[id]; else next[id] = qty;
          return next;
        });
      })
      .subscribe();

    return () => {
      active = false;
      controller.abort();
      void supabase.removeChannel(ch);
    };
  }, [attempt]);

  return { products, stock, loading, error, retry: () => setAttempt((n) => n + 1) };
}
