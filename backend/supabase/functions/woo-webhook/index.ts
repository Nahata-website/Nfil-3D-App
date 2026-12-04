// ============================================================
// WooCommerce stock webhook receiver (Edge Function)
// Configure in WooCommerce: WooCommerce > Settings > Advanced >
// Webhooks > "Product updated" -> POST to this function URL, with
// a shared secret. Fires the instant stock changes on the website,
// so the app's live stock stays in sync between full syncs.
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SECRET = Deno.env.get("WOO_WEBHOOK_SECRET")!;

const hmac = async (body: string) => {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
};

Deno.serve(async (req) => {
  const body = await req.text();
  // WooCommerce signs the payload with base64(HMAC-SHA256(body, secret))
  const sig = req.headers.get("x-wc-webhook-signature") ?? "";
  if ((await hmac(body)) !== sig) return new Response("Bad signature", { status: 401 });

  const p = JSON.parse(body);
  const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const qty = p.stock_quantity ?? (p.stock_status === "instock" ? 999 : 0);

  await supa.from("stock").update({ quantity: qty, updated_at: new Date().toISOString() }).eq("woo_id", p.id);
  return new Response("OK");
});
