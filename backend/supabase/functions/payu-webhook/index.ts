// ============================================================
// PayU — payment webhook / callback verifier (Edge Function)
// PayU POSTs the transaction result here. We verify the REVERSE
// hash, and only then mark the order paid, decrement stock and
// award loyalty points. This is the single trusted confirmation.
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PAYU_SALT = Deno.env.get("PAYU_MERCHANT_SALT")!;
const PAYU_KEY  = Deno.env.get("PAYU_MERCHANT_KEY")!;

const sha512 = async (s: string) => {
  const buf = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req) => {
  const form = await req.formData();
  const p = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));

  // reverse hash: sha512(SALT|status|||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
  const str = `${PAYU_SALT}|${p.status}|||||||||||${p.email}|${p.firstname}|${p.productinfo}|${p.amount}|${p.txnid}|${PAYU_KEY}`;
  const expected = await sha512(str);
  if (expected !== p.hash) return new Response("Hash mismatch", { status: 400 });

  const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: order } = await supa.from("orders").select("*").eq("payu_txnid", p.txnid).single();
  if (!order) return new Response("Order not found", { status: 404 });
  if (order.status === "paid") return new Response("OK"); // idempotent

  if (p.status === "success") {
    // decrement stock for each item (atomic)
    const { data: its } = await supa.from("order_items").select("product_id,quantity").eq("order_id", order.id);
    for (const it of its ?? []) {
      await supa.rpc("decrement_stock", { p_product: it.product_id, p_qty: it.quantity });
    }
    const pts = Math.floor(Number(order.total) * 0.02); // 2% loyalty
    await supa.from("orders").update({ status: "paid", payu_payment_id: p.mihpayid, points_earned: pts }).eq("id", order.id);
    await supa.from("points_ledger").insert({ user_id: order.user_id, order_id: order.id, delta: pts, reason: "order" });
    await supa.rpc("increment_points", { p_user: order.user_id, p_delta: pts }).catch(() => {});
    // clear cart
    const { data: cart } = await supa.from("carts").select("id").eq("user_id", order.user_id).single();
    if (cart) await supa.from("cart_items").delete().eq("cart_id", cart.id);
  } else {
    await supa.from("orders").update({ status: "cancelled" }).eq("id", order.id);
  }
  return new Response("OK");
});
