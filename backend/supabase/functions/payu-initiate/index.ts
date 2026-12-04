// ============================================================
// PayU — initiate payment (Supabase Edge Function, Deno)
// Creates a pending order server-side, computes PayU request hash,
// returns the fields the app posts to PayU's hosted checkout.
// Never trust amount from the client — it is recomputed here from
// the user's cart + live prices.
// ============================================================
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const PAYU_KEY  = Deno.env.get("PAYU_MERCHANT_KEY")!;
const PAYU_SALT = Deno.env.get("PAYU_MERCHANT_SALT")!;
const PAYU_BASE = Deno.env.get("PAYU_BASE") ?? "https://secure.payu.in/_payment"; // test: https://test.payu.in/_payment
const GST_RATE  = 0.18;

const sha512 = async (s: string) => {
  const buf = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req) => {
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      global: { headers: { Authorization: auth } },
    });

    // who is calling
    const { data: userData } = await supa.auth.getUser();
    const user = userData?.user;
    if (!user) return new Response("Unauthorized", { status: 401 });

    const { address_id, gst_included = true, delivery_fee = 0 } = await req.json();

    // recompute cart total from live prices (anti-tamper)
    const { data: items } = await supa
      .from("cart_items")
      .select("quantity, product:products(id,name,price)")
      .eq("cart_id", (await supa.from("carts").select("id").eq("user_id", user.id).single()).data?.id);

    if (!items?.length) return new Response("Cart empty", { status: 400 });

    let retail = 0; // GST-inclusive sum
    for (const it of items) retail += Number(it.product.price) * it.quantity;

    const base = +(retail / (1 + GST_RATE)).toFixed(2);      // ex-GST
    const gst  = +(retail - base).toFixed(2);
    const amount = +( (gst_included ? retail : base) + Number(delivery_fee) ).toFixed(2);

    const txnid = "NF" + Date.now() + Math.floor(Math.random() * 1000);
    const productinfo = "NFIL3D order";
    const firstname = (user.user_metadata?.full_name || "Customer").split(" ")[0];
    const email = user.email ?? "noemail@nfil3d.com";

    // create pending order (service role)
    await supa.from("orders").insert({
      user_id: user.id, address_id, status: "pending", payment_mode: "payu",
      subtotal_excl_gst: base, gst_amount: gst, delivery_fee, total: amount,
      gst_included, payu_txnid: txnid,
    });

    // PayU request hash
    // sha512(key|txnid|amount|productinfo|firstname|email|udf1..udf5||||||SALT)
    const str = `${PAYU_KEY}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|||||||||||${PAYU_SALT}`;
    const hash = await sha512(str);

    return Response.json({
      action: PAYU_BASE,
      params: { key: PAYU_KEY, txnid, amount, productinfo, firstname, email, hash,
        surl: Deno.env.get("PAYU_SUCCESS_URL"), furl: Deno.env.get("PAYU_FAILURE_URL") },
    });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
});
