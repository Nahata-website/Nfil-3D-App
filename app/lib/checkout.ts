// Order placement + Cashfree hand-off. Talks to Supabase + the edge functions.
import { Linking, Platform } from "react-native";
import Constants from "expo-constants";
import { supabase, GST_RATE } from "./supabase";
import { CartLine } from "./store";

const FN_BASE = (Constants.expoConfig?.extra?.supabaseUrl as string) + "/functions/v1";

export type PlacedOrder = { id: string; total: number };

/** Create the order + line items in Supabase and decrement stock. Returns the order id. */
export async function createOrder(args: {
  cart: CartLine[];
  gstOn: boolean;
  deliveryFee: number;
  payMethod: "upi" | "card" | "cod";
  address: any;
  discount?: number;        // display only — the server computes the amount actually charged
  offerId?: string | null;
}): Promise<PlacedOrder> {
  const { cart, gstOn, deliveryFee, payMethod, address, discount = 0 } = args;
  const exSub = cart.reduce((a, c) => a + (c.price / (1 + GST_RATE)) * c.qty, 0);
  const gst = gstOn ? exSub * GST_RATE : 0;
  const total = Math.max(0, exSub + gst + deliveryFee - discount);

  const { data: user } = await supabase.auth.getUser();
  const mode = payMethod === "cod" ? "cod" : "cashfree";
  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      user_id: user.user?.id,
      status: payMethod === "cod" ? "cod_confirmed" : "pending",
      payment_mode: mode,
      subtotal_excl_gst: exSub,
      gst_amount: gst,
      delivery_fee: deliveryFee,
      total,
      gst_included: gstOn,
    })
    .select("id,total")
    .single();
  if (error) throw error;

  const items = cart.map((c) => ({
    order_id: order.id,
    product_id: c.id,
    name: c.name,
    price: c.price,
    quantity: c.qty,
  }));
  // Prices, totals and (for COD) stock are set by the database, never trusted from the app.
  const { error: itemsError } = await supabase.from("order_items").insert(items);
  if (itemsError) throw itemsError;

  // Best-effort automation: push confirmed COD orders to WooCommerce + send notifications
  if (payMethod === "cod") {
    void syncOrderAutomation(order.id as string, address, user.user?.email);
  }
  return { id: order.id as string, total: order.total as number };
}

/** Fire-and-forget WooCommerce order push + email/WhatsApp notification. */
export async function syncOrderAutomation(orderId: string, address?: any, email?: string) {
  try {
    const { data: sess } = await supabase.auth.getSession();
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
    };
    await Promise.allSettled([
      fetch(`${FN_BASE}/woo-order-push`, {
        method: "POST",
        headers,
        body: JSON.stringify({ orderId, address }),
      }),
      fetch(`${FN_BASE}/notify-order`, {
        method: "POST",
        headers,
        body: JSON.stringify({ orderId, email, phone: address?.phone, event: "order_placed" }),
      }),
    ]);
  } catch {}
}

/** Web address of this app (where pay.html is served). */
const WEB_ORIGIN = "https://nfil3d-app.graphics-nahata.workers.dev";

/**
 * Start a Cashfree hosted-checkout payment for an existing pending order.
 * The `cashfree` edge function computes the amount server-side and returns a
 * payment session; pay.html opens Cashfree's checkout with it. After paying,
 * Cashfree sends the customer back to /order/<id> (payment verified server-side).
 */
export async function startCashfree(orderId: string, address?: any): Promise<void> {
  const { data: sess } = await supabase.auth.getSession();
  const res = await fetch(`${FN_BASE}/cashfree/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
    },
    body: JSON.stringify({ orderId, address }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.payment_session_id) {
    throw new Error(data.error || "Online payment is not available right now. Please choose Cash on Delivery.");
  }
  const payUrl =
    `${Platform.OS === "web" ? "" : WEB_ORIGIN}/pay.html` +
    `?session=${encodeURIComponent(data.payment_session_id)}&mode=${data.mode === "production" ? "production" : "sandbox"}`;
  if (Platform.OS === "web" && typeof window !== "undefined") window.location.assign(payUrl);
  else await Linking.openURL(payUrl);
}
