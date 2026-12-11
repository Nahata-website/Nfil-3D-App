// Sends Email (Resend) + WhatsApp (Webhook/Interakt/Meta) notifications for order events.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { orderId, email, phone, event = "order_update" } = await req.json();
    if (!orderId) {
      return new Response(JSON.stringify({ error: "orderId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: order } = await sb
      .from("orders")
      .select("id, order_no, status, total, payment_mode, tracking_url")
      .eq("id", orderId)
      .single();

    if (!order) {
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const results: Record<string, string> = {};
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const waWebhook = Deno.env.get("WHATSAPP_WEBHOOK_URL");

    if (resendKey && email) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: "NFIL3D <orders@nfil3d.com>",
          to: [email],
          subject: `NFIL3D Order ${order.order_no}: ${order.status.replace(/_/g, " ").toUpperCase()}`,
          html: `<p>Your order <strong>${order.order_no}</strong> is now <strong>${order.status}</strong>.</p><p>Total: ₹${order.total}</p>${order.tracking_url ? `<p><a href="${order.tracking_url}">Track shipment</a></p>` : ""}`,
        }),
      });
      results.email = emailRes.ok ? "sent" : `failed_${emailRes.status}`;
    } else {
      results.email = "skipped";
    }

    if (waWebhook && phone) {
      const waRes = await fetch(waWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          event,
          order_no: order.order_no,
          status: order.status,
          total: order.total,
          tracking_url: order.tracking_url,
        }),
      });
      results.whatsapp = waRes.ok ? "sent" : `failed_${waRes.status}`;
    } else {
      results.whatsapp = "skipped";
    }

    return new Response(JSON.stringify({ ok: true, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
