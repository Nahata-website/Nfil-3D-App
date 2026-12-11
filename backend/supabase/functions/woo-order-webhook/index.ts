// Receives WooCommerce order.updated webhooks and syncs status + tracking into Supabase.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function mapWooStatus(wooStatus: string): string | null {
  switch (String(wooStatus || "").toLowerCase()) {
    case "processing":
      return "packed";
    case "shipped":
    case "in-transit":
    case "out-for-delivery":
      return "shipped";
    case "completed":
      return "delivered";
    case "cancelled":
    case "failed":
      return "cancelled";
    case "refunded":
      return "refunded";
    default:
      return null;
  }
}

async function verifySignature(rawBody: string, sigHeader: string | null, secret: string): Promise<boolean> {
  if (!secret) return true;
  if (!sigHeader) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const expected = btoa(String.fromCharCode(...new Uint8Array(mac)));
  return expected === sigHeader.trim();
}

Deno.serve(async (req) => {
  try {
    const rawBody = await req.text();
    const secret = Deno.env.get("WOO_ORDER_WEBHOOK_SECRET") || Deno.env.get("WOO_WEBHOOK_SECRET") || "";
    const sig = req.headers.get("x-wc-webhook-signature");

    if (!(await verifySignature(rawBody, sig, secret))) {
      return new Response("Invalid signature", { status: 401 });
    }

    const payload = JSON.parse(rawBody || "{}");
    const wooOrderId = payload?.id;
    if (!wooOrderId) {
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    const nextStatus = mapWooStatus(payload.status);
    const meta = Array.isArray(payload.meta_data) ? payload.meta_data : [];
    const trackingUrl =
      meta.find((m: any) => m.key === "_tracking_url" || m.key === "tracking_url")?.value || null;
    const awb =
      meta.find((m: any) => m.key === "_awb_number" || m.key === "awb_number")?.value || null;

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const patch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (nextStatus) patch.status = nextStatus;
    if (trackingUrl) patch.tracking_url = String(trackingUrl);
    if (awb) patch.awb_number = String(awb);

    const { data, error } = await sb
      .from("orders")
      .update(patch)
      .eq("woo_order_id", wooOrderId)
      .select("id, status")
      .maybeSingle();

    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, updated: data }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
