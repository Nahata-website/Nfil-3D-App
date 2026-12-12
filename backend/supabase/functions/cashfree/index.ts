// ============================================================
// Cashfree Payments — one Edge Function, three routes
//
//   POST /cashfree/create   (signed-in app user)  -> creates / reuses the Cashfree
//                            order for an existing pending app order and returns
//                            { payment_session_id, mode } for Cashfree hosted checkout.
//   POST /cashfree/webhook  (Cashfree)  -> signature-checked payment notification.
//   GET  /cashfree/return?order_id=...   -> customer comes back from checkout;
//                            we confirm with Cashfree, then redirect to the order page.
//
// The amount always comes from the database (catalog prices, computed by DB
// triggers) — never from the app. An order is marked paid only after Cashfree's
// own API says PAID and the paid amount matches.
//
// Secrets (Supabase > Edge Functions > Secrets):
//   CASHFREE_APP_ID, CASHFREE_SECRET_KEY, CASHFREE_ENV = sandbox | production
//   APP_URL (optional, default https://nfil3d-app.graphics-nahata.workers.dev)
// Deploy with verify_jwt = false (this function checks the user token itself).
// ============================================================
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

const API_VERSION = "2025-01-01";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const APP_URL = (Deno.env.get("APP_URL") || "https://nfil3d-app.graphics-nahata.workers.dev").replace(/\/$/, "");
const FN_URL = `${SUPABASE_URL}/functions/v1/cashfree`;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function cfConfig() {
  const appId = Deno.env.get("CASHFREE_APP_ID");
  const secret = Deno.env.get("CASHFREE_SECRET_KEY");
  const env = (Deno.env.get("CASHFREE_ENV") || "sandbox").toLowerCase() === "production" ? "production" : "sandbox";
  if (!appId || !secret) return null;
  const base = env === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
  return { appId, secret, env, base };
}

async function cf(path: string, init: RequestInit = {}) {
  const c = cfConfig()!;
  const res = await fetch(`${c.base}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-api-version": API_VERSION,
      "x-client-id": c.appId,
      "x-client-secret": c.secret,
      ...(init.headers ?? {}),
    },
  });
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  return { ok: res.ok, status: res.status, data };
}

const digits = (s: unknown) => String(s ?? "").replace(/\D/g, "");
function indianMobile(s: unknown): string | null {
  let d = digits(s);
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

// ---------- POST /create ----------
async function createPayment(req: Request, supa: SupabaseClient) {
  const c = cfConfig();
  if (!c) return json({ error: "Cashfree keys are not configured yet." }, 503);

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: u } = await supa.auth.getUser(token);
  const user = u?.user;
  if (!user) return json({ error: "Please sign in again." }, 401);

  const body = await req.json().catch(() => ({}));
  const orderId = String(body.orderId ?? body.order_id ?? "");
  const address = body.address ?? null;
  if (!orderId) return json({ error: "orderId is required" }, 400);

  const { data: order } = await supa.from("orders").select("*").eq("id", orderId).eq("user_id", user.id).maybeSingle();
  if (!order) return json({ error: "Order not found" }, 404);
  if (order.status !== "pending") return json({ error: `Order is already ${order.status}.` }, 409);
  if (order.payment_mode !== "cashfree") return json({ error: "This order is not an online-payment order." }, 400);

  const { count } = await supa.from("order_items").select("id", { count: "exact", head: true }).eq("order_id", orderId);
  if (!count) return json({ error: "Order has no items." }, 400);

  const amount = Math.round(Number(order.total) * 100) / 100;
  if (!(amount >= 1)) return json({ error: "Order total is too low." }, 400);

  const { data: profile } = await supa.from("profiles").select("full_name, phone, email").eq("id", user.id).maybeSingle();
  const phone = indianMobile(address?.phone) ?? indianMobile(profile?.phone) ?? indianMobile(user.phone);
  if (!phone) return json({ error: "Please add a valid 10-digit mobile number to your delivery address." }, 400);

  if (address) await supa.from("orders").update({ shipping_address: address }).eq("id", orderId);

  // Reuse an existing, still-active Cashfree order (customer retrying).
  const existing = await cf(`/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
  if (existing.ok && existing.data?.order_status === "ACTIVE" && Number(existing.data.order_amount) === amount) {
    return json({ payment_session_id: existing.data.payment_session_id, mode: c.env, order_id: orderId });
  }
  if (existing.ok && existing.data?.order_status === "PAID") {
    await finalizeOrder(supa, orderId);
    return json({ error: "This order is already paid." }, 409);
  }

  // A previous Cashfree order with a different amount or expired: use a new attempt id.
  const cfOrderId = existing.ok ? `${orderId}-r${Date.now().toString(36)}`.slice(0, 45) : orderId;
  const created = await cf("/orders", {
    method: "POST",
    headers: { "x-idempotency-key": crypto.randomUUID() },
    body: JSON.stringify({
      order_id: cfOrderId,
      order_amount: amount,
      order_currency: "INR",
      customer_details: {
        customer_id: user.id.replace(/[^a-zA-Z0-9_-]/g, ""),
        customer_phone: phone,
        customer_email: user.email || profile?.email || undefined,
        customer_name: (address?.name || profile?.full_name || "NFIL3D Customer").slice(0, 100),
      },
      order_meta: {
        return_url: `${FN_URL}/return?order_id=${orderId}`,
        notify_url: `${FN_URL}/webhook`,
      },
      order_note: `NFIL3D app order ${order.order_no ?? orderId.slice(0, 8)}`,
      order_tags: { app_order_id: orderId },
    }),
  });
  if (!created.ok) {
    console.error("cashfree create failed", created.status, JSON.stringify(created.data));
    return json({ error: created.data?.message || "Could not start payment. Please try again." }, 502);
  }
  await supa.from("orders").update({ cf_order_id: cfOrderId, updated_at: new Date().toISOString() }).eq("id", orderId);
  return json({ payment_session_id: created.data.payment_session_id, mode: c.env, order_id: orderId });
}

// ---------- confirm with Cashfree and mark paid (idempotent) ----------
async function finalizeOrder(supa: SupabaseClient, orderId: string): Promise<"paid" | "pending" | "unknown"> {
  const { data: order } = await supa.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (!order) return "unknown";
  if (order.status === "paid") return "paid";
  if (order.status !== "pending" || order.payment_mode !== "cashfree") return "unknown";

  const cfOrderId = order.cf_order_id || orderId;
  const pays = await cf(`/orders/${encodeURIComponent(cfOrderId)}/payments`, { method: "GET" });
  if (!pays.ok || !Array.isArray(pays.data)) return "pending";
  const success = pays.data.find((p: any) => p.payment_status === "SUCCESS");
  if (!success) return "pending";

  const expected = Math.round(Number(order.total) * 100) / 100;
  if (Math.abs(Number(success.payment_amount) - expected) > 0.01) {
    console.error("cashfree amount mismatch", orderId, success.payment_amount, expected);
    return "pending";
  }

  const pts = Math.floor(expected * 0.02); // 2% loyalty points
  // Only the first caller wins (status = pending guard) — webhook and return can race.
  const { data: won } = await supa
    .from("orders")
    .update({ status: "paid", cf_payment_id: String(success.cf_payment_id), points_earned: pts, updated_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "pending")
    .select("id, user_id, shipping_address")
    .maybeSingle();
  if (!won) return "paid";

  const { data: items } = await supa.from("order_items").select("product_id, quantity").eq("order_id", orderId);
  for (const it of items ?? []) {
    await supa.rpc("decrement_stock", { p_product: it.product_id, p_qty: it.quantity });
  }
  if (pts > 0) {
    await supa.from("points_ledger").insert({ user_id: won.user_id, order_id: orderId, delta: pts, reason: "order" });
    await supa.rpc("increment_points", { p_user: won.user_id, p_delta: pts });
  }
  const { data: cart } = await supa.from("carts").select("id").eq("user_id", won.user_id).maybeSingle();
  if (cart) await supa.from("cart_items").delete().eq("cart_id", cart.id);

  // Push to WooCommerce + notify customer (best effort, same as COD flow).
  const headers = { "Content-Type": "application/json", Authorization: `Bearer ${SERVICE_KEY}` };
  await Promise.allSettled([
    fetch(`${SUPABASE_URL}/functions/v1/woo-order-push`, {
      method: "POST", headers, body: JSON.stringify({ orderId, address: won.shipping_address }),
    }),
    fetch(`${SUPABASE_URL}/functions/v1/notify-order`, {
      method: "POST", headers, body: JSON.stringify({ orderId, event: "payment_success" }),
    }),
  ]);
  return "paid";
}

// ---------- POST /webhook ----------
async function verifySignature(raw: string, ts: string | null, sig: string | null, secret: string) {
  if (!ts || !sig) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ts + raw));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

async function webhook(req: Request, supa: SupabaseClient) {
  const c = cfConfig();
  if (!c) return new Response("not configured", { status: 503 });
  const raw = await req.text();
  const ok = await verifySignature(raw, req.headers.get("x-webhook-timestamp"), req.headers.get("x-webhook-signature"), c.secret);
  if (!ok) return new Response("Invalid signature", { status: 401 });

  let evt: any = {};
  try { evt = JSON.parse(raw); } catch { return new Response("OK"); }
  const cfOrderId: string = evt?.data?.order?.order_id ?? "";
  const appOrderId: string = evt?.data?.order?.order_tags?.app_order_id ?? cfOrderId.slice(0, 36);
  if (/^[0-9a-f-]{36}$/i.test(appOrderId)) await finalizeOrder(supa, appOrderId); // re-checks with Cashfree API
  return new Response("OK"); // always 200 once verified, so Cashfree stops retrying
}

// ---------- GET /return ----------
async function returned(url: URL, supa: SupabaseClient) {
  const orderId = url.searchParams.get("order_id") ?? "";
  if (/^[0-9a-f-]{36}$/i.test(orderId) && cfConfig()) {
    const result = await finalizeOrder(supa, orderId);
    return Response.redirect(`${APP_URL}/order/${orderId}?payment=${result === "paid" ? "success" : "pending"}`, 302);
  }
  return Response.redirect(`${APP_URL}/orders`, 302);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  const supa = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  try {
    if (req.method === "POST" && url.pathname.endsWith("/create")) return await createPayment(req, supa);
    if (req.method === "POST" && url.pathname.endsWith("/webhook")) return await webhook(req, supa);
    if (req.method === "GET" && url.pathname.endsWith("/return")) return await returned(url, supa);
    return json({ error: "Not found" }, 404);
  } catch (e) {
    console.error("cashfree function error", e);
    return json({ error: "Payment service error. Please try again." }, 500);
  }
});
