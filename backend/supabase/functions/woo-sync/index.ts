// ============================================================
// WooCommerce -> Supabase catalog + stock sync (Edge Function)
// Pulls all products from nfil3d.com (WooCommerce REST API) and
// upserts them into products + stock. Run on a schedule (cron)
// for a periodic full sync; the webhook (woo-webhook) handles
// instant stock changes between runs.
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const WOO_URL = Deno.env.get("WOO_URL")!;            // https://nfil3d.com
const WOO_KEY = Deno.env.get("WOO_CONSUMER_KEY")!;
const WOO_SECRET = Deno.env.get("WOO_CONSUMER_SECRET")!;

function material(name: string): string {
  const l = name.toLowerCase();
  if (l.includes("petg")) return "PETG";
  if (l.includes("tpu")) return "TPU";
  if (l.includes("nylon")) return "Nylon";
  if (l.includes("abs")) return "ABS";
  if (l.includes("rpla")) return "rPLA";
  if (l.includes("pla")) return "PLA+";
  return "";
}
// Many filament ranges on the site ("Premium HS PLA+", "PETG Clear Series",
// "HI ABS +") don't say "filament", and 3D pen refill packs sit under
// filaments, so the product name is checked as well as its categories.
function category(cats: any[], name = ""): string {
  const names = (cats ?? []).map((c) => c.name.toLowerCase()).join(" ");
  const n = name.toLowerCase();
  if (names.includes("3d models") || /printable models|stl files|printer files|papercraft/.test(n)) return "model";
  if (/3d\s*pen/.test(n) || names.includes("pen")) return "pen";
  if (names.includes("printer")) return "printer";
  if (names.includes("filament") || /\b(pla\+?|rpla|petg|abs\+?|tpu|asa|hips|nylon|resin)\b|1\.75\s*mm/.test(n + " " + names)) return "filament";
  if (/\b(printer|ender|halot|creality)\b/.test(n)) return "printer";
  return "other";
}

Deno.serve(async () => {
  const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const auth = "Basic " + btoa(`${WOO_KEY}:${WOO_SECRET}`);
  let page = 1, total = 0;

  while (true) {
    const res = await fetch(`${WOO_URL}/wp-json/wc/v3/products?per_page=100&page=${page}&status=publish`, {
      headers: { Authorization: auth },
    });
    if (!res.ok) return new Response(`Woo error ${res.status}`, { status: 502 });
    const products = await res.json();
    if (!products.length) break;

    for (const p of products) {
      await supa.rpc("upsert_catalog", {
        p_woo: p.id,
        p_sku: p.sku ?? "",
        p_name: p.name,
        p_category: category(p.categories, p.name),
        p_material: material(p.name),
        p_price: Number(p.price || p.regular_price || 0),
        p_regular: Number(p.regular_price || 0),
        p_image: p.images?.[0]?.src ?? "",
        p_source: p.permalink ?? "",
        p_qty: p.stock_quantity ?? (p.stock_status === "instock" ? 999 : 0),
      });
      total++;
    }
    page++;
  }
  return Response.json({ synced: total });
});
