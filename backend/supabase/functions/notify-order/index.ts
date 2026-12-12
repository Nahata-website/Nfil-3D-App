// Sends Email (Resend) + WhatsApp (Webhook/Interakt/Meta) notifications for order events.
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
    const body = await req.json();
    const { orderId, event = "order_update" } = body;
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
      .select("id, user_id, order_no, status, total, payment_mode, tracking_url, shipping_address")
      .eq("id", orderId)
      .single();

    if (!order) {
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

    // Recipients always come from the order's own customer — never from the request —
    // so this endpoint can't be used to message arbitrary people.
    let email: string | null = null;
    let phone: string | null = null;
    if (order.user_id) {
      const { data: owner } = await sb.auth.admin.getUserById(order.user_id);
      email = owner?.user?.email ?? null;
      const { data: prof } = await sb.from("profiles").select("phone").eq("id", order.user_id).maybeSingle();
      phone = (order.shipping_address as any)?.phone ?? prof?.phone ?? null;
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
