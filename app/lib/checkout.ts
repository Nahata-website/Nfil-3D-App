// Order placement + PayU hand-off. Talks to Supabase + the edge functions.
import { Linking } from "react-native";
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
  discount?: number;        // bank offer shown at checkout; PayU confirms it at payment
  offerId?: string | null;
}): Promise<PlacedOrder> {
  const { cart, gstOn, deliveryFee, payMethod, address, discount = 0 } = args;
  const exSub = cart.reduce((a, c) => a + (c.price / (1 + GST_RATE)) * c.qty, 0);
  const gst = gstOn ? exSub * GST_RATE : 0;
  const total = Math.max(0, exSub + gst + deliveryFee - discount);

  const { data: user } = await supabase.auth.getUser();
  const mode = payMethod === "cod" ? "cod" : "payu";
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
  await supabase.from("order_items").insert(items);

  // decrement live stock for each line (RPC enforces no-oversell)
  await Promise.all(
    cart.map((c) => supabase.rpc("decrement_stock", { p_product: c.id, p_qty: c.qty }))
  );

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

/**
 * Start a PayU hosted-checkout payment for an existing order.
 * The edge function computes the amount + hash server-side (never trust the client),
 * returns the PayU action URL + fields; we open PayU's hosted page.
 * Deploy `payu-initiate` and set PayU keys for this to return a live URL.
 */
export async function startPayU(orderId: string): Promise<void> {
  const { data: sess } = await supabase.auth.getSession();
  const res = await fetch(`${FN_BASE}/payu-initiate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${sess.session?.access_token ?? ""}`,
    },
    body: JSON.stringify({ order_id: orderId }),
  });
  if (!res.ok) throw new Error("PayU not ready (deploy payu-initiate + set keys)");
  const { payment_url } = await res.json();
  if (payment_url) await Linking.openURL(payment_url);
}
