// Push a confirmed NFIL3D app order into WooCommerce (nfil3d.com)
// Requires WOO_URL, WOO_CONSUMER_KEY, WOO_CONSUMER_SECRET (Read/Write)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Who may call this: the backend (service-role key), the order's owner, or an admin.
async function authorize(req: Request, sb: any, ownerId: string | null) {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (token && svc && token === svc) return { ok: true, service: true, user: null as any };
  if (!token) return { ok: false, service: false, user: null as any };
  const { data } = await sb.auth.getUser(token);
  const user = data?.user;
  if (!user) return { ok: false, service: false, user: null as any };
  if (ownerId && user.id === ownerId) return { ok: true, service: false, user };
  const { data: p } = await sb.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
  return { ok: Boolean(p?.is_admin), service: false, user };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { orderId, address: bodyAddress } = await req.json();
    if (!orderId) {
      return new Response(JSON.stringify({ error: "orderId is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: order, error: orderErr } = await sb
      .from("orders")
      .select("*, order_items(product_id, name, price, quantity, products(woo_id))")
      .eq("id", orderId)
      .single();

    if (orderErr || !order) {
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const auth = await authorize(req, sb, order.user_id);
    if (!auth.ok) {
      return new Response(JSON.stringify({ error: "Not allowed" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Only confirmed orders go to WooCommerce: COD placed, or online payment verified.
    if (order.status !== "cod_confirmed" && order.status !== "paid") {
      return new Response(JSON.stringify({ error: `Order is ${order.status}; only confirmed orders are pushed.` }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (order.woo_order_id) {
      return new Response(
        JSON.stringify({ ok: true, woo_order_id: order.woo_order_id, already_synced: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const wooUrl = Deno.env.get("WOO_URL") || "https://nfil3d.com";
    const ck = Deno.env.get("WOO_CONSUMER_KEY");
    const cs = Deno.env.get("WOO_CONSUMER_SECRET");
    if (!ck || !cs) {
      return new Response(
        JSON.stringify({ ok: false, skipped: true, reason: "Missing WOO_CONSUMER_KEY/SECRET" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const address: any = bodyAddress ?? order.shipping_address ?? null;
    const fullName = String(address?.name || "NFIL3D Customer").trim();
    const parts = fullName.split(/\s+/);
    const firstName = parts[0] || "NFIL3D";
    const lastName = parts.slice(1).join(" ") || "Customer";

    const lineItems = (order.order_items || [])
      .filter((it: any) => it.products?.woo_id)
      .map((it: any) => ({
        product_id: Number(it.products.woo_id),
        quantity: Number(it.quantity),
      }));

    const wooPayload = {
      payment_method: order.payment_mode === "cod" ? "cod" : order.payment_mode,
      payment_method_title:
        order.payment_mode === "cod" ? "Cash on Delivery (App)" : order.payment_mode === "cashfree" ? "Cashfree (App)" : "PayU (App)",
      set_paid: order.status === "paid",
      status: order.status === "paid" || order.status === "cod_confirmed" ? "processing" : "pending",
      billing: {
        first_name: firstName,
        last_name: lastName,
        address_1: address?.line || "",
        phone: address?.phone || "",
        country: "IN",
      },
      shipping: {
        first_name: firstName,
        last_name: lastName,
        address_1: address?.line || "",
        country: "IN",
      },
      line_items: lineItems,
      shipping_lines: order.delivery_fee > 0
        ? [{ method_id: "flat_rate", method_title: "App Shipping", total: String(order.delivery_fee) }]
        : [],
      meta_data: [
        { key: "_nfil3d_app_order_id", value: order.id },
        { key: "_nfil3d_app_order_no", value: order.order_no },
      ],
    };

    const authHeader = "Basic " + btoa(`${ck}:${cs}`);
    const wooRes = await fetch(`${wooUrl}/wp-json/wc/v3/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify(wooPayload),
    });

    const wooData = await wooRes.json();
    if (!wooRes.ok) {
      return new Response(JSON.stringify({ error: "WooCommerce error", detail: wooData }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await sb
      .from("orders")
      .update({ woo_order_id: wooData.id, updated_at: new Date().toISOString() })
      .eq("id", order.id);

    return new Response(JSON.stringify({ ok: true, woo_order_id: wooData.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
