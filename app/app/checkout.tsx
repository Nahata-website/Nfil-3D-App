import { useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, Switch, Alert, ActivityIndicator, Platform } from "react-native";
import { useRouter, Stack } from "expo-router";
import { inr } from "../lib/supabase";
import { useStore, exSubtotal, gstAmount, grandTotal, toggleGst, clearCart, cartCount } from "../lib/store";
import { useColors } from "../lib/theme";
import { createOrder, startCashfree } from "../lib/checkout";
import { Ionicons } from "@expo/vector-icons";
import { BANK_OFFERS, offerDiscount, offerSummary } from "../lib/offers";

const DELIVERY = [
  { key: "standard", label: "Standard", sub: "2–3 days", fee: 0 },
  { key: "express", label: "Express", sub: "Next day", fee: 99 },
];
const PAY = [
  { key: "upi", label: "UPI", sub: "GPay, PhonePe, Paytm" },
  { key: "card", label: "Card", sub: "Credit or debit" },
  { key: "cod", label: "Cash on delivery", sub: "Pay when it arrives" },
] as const;

export default function Checkout() {
  const router = useRouter();
  const c = useColors();
  const cart = useStore((s) => s.cart);
  const gstOn = useStore((s) => s.gstOn);
  const ADDRESS = useStore((s) => s.address);
  const count = useStore(cartCount);
  const [delivery, setDelivery] = useState("standard");
  const [pay, setPay] = useState<"upi" | "card" | "cod">("upi");
  const [busy, setBusy] = useState(false);
  const [offerId, setOfferId] = useState<string | null>(null);

  const fee = DELIVERY.find((d) => d.key === delivery)!.fee;
  const sub = useStore(exSubtotal);
  const gst = useStore(gstAmount);
  const gross = useStore((s) => grandTotal(s, fee));
  // Bank offer: applies only with its payment method and above its minimum order.
  const offer = BANK_OFFERS.find((o) => o.id === offerId) ?? null;
  const discount = offer ? offerDiscount(offer, pay, gross) : 0;
  const total = gross - discount;
  const chooseOffer = (id: string) => {
    if (offerId === id) return setOfferId(null);
    const o = BANK_OFFERS.find((x) => x.id === id)!;
    setOfferId(id);
    setPay(o.method); // switch to the payment method the offer needs
  };

  async function place() {
    if (!cart.length) return;
    setBusy(true);
    try {
      const order = await createOrder({ cart, gstOn, deliveryFee: fee, payMethod: pay, address: ADDRESS, discount, offerId: discount ? offerId : null });
      if (pay === "cod") {
        router.push({ pathname: "/payment", params: { id: order.id, total: String(total), mode: pay } });
      } else {
        // UPI / card / netbanking / wallets: Cashfree hosted checkout. Cart is cleared once payment is confirmed.
        await startCashfree(order.id, ADDRESS);
      }
    } catch (e: any) {
      const msg = e?.message ?? "Something went wrong";
      if (Platform.OS === "web" && typeof window !== "undefined") window.alert(msg); // Alert.alert is a no-op on web
      else Alert.alert("Order failed", msg);
    } finally { setBusy(false); }
  }

  const Row = ({ label, val, bold }: { label: string; val: string; bold?: boolean }) => (
    <View style={st.sumRow}>
      <Text style={{ color: bold ? c.label : c.label2, fontWeight: bold ? "700" : "400" }}>{label}</Text>
      <Text style={{ color: c.label, fontWeight: bold ? "700" : "500" }}>{val}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Checkout", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <Section title="DELIVER TO" c={c}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.label, fontWeight: "600" }}>{ADDRESS.name}</Text>
              <Text style={{ color: c.label2, marginTop: 2 }}>{ADDRESS.line}</Text>
              <Text style={{ color: c.label2, marginTop: 2 }}>{ADDRESS.phone}</Text>
            </View>
            <Pressable hitSlop={8} onPress={() => router.push("/address")} style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              <Ionicons name="create-outline" size={16} color={c.label} />
              <Text style={{ color: c.label, fontWeight: "700", fontSize: 13 }}>Edit</Text>
            </Pressable>
          </View>
        </Section>

        <Section title="DELIVERY" c={c}>
          {DELIVERY.map((d) => (
            <Pressable key={d.key} style={[st.opt, { borderColor: delivery === d.key ? c.label : c.sep }]} onPress={() => setDelivery(d.key)}>
              <View><Text style={{ color: c.label, fontWeight: "600" }}>{d.label}</Text><Text style={{ color: c.label2, fontSize: 12 }}>{d.sub}</Text></View>
              <Text style={{ color: c.label, fontWeight: "600" }}>{d.fee ? inr(d.fee) : "Free"}</Text>
            </Pressable>
          ))}
        </Section>

        <Section title="PAYMENT" c={c}>
          {PAY.map((p) => (
            <Pressable key={p.key} style={[st.opt, { borderColor: pay === p.key ? c.label : c.sep }]} onPress={() => setPay(p.key)}>
              <View><Text style={{ color: c.label, fontWeight: "600" }}>{p.label}</Text><Text style={{ color: c.label2, fontSize: 12 }}>{p.sub}</Text></View>
              <View style={[st.radio, { borderColor: pay === p.key ? c.label : c.sep }]}>{pay === p.key && <View style={[st.dot, { backgroundColor: c.label }]} />}</View>
            </Pressable>
          ))}
          {pay !== "cod" && <Text style={{ color: c.label2, fontSize: 12, marginTop: 6 }}>Secure payment via PayU.</Text>}
        </Section>

        {BANK_OFFERS.length > 0 && (
          <Section title="BANK OFFERS" c={c}>
            {BANK_OFFERS.map((o) => {
              const on = offerId === o.id;
              const ok = o.method === pay && gross >= o.minOrder;
              const short = Math.max(0, o.minOrder - gross);
              return (
                <Pressable key={o.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => chooseOffer(o.id)}
                  style={[st.offer, { borderColor: on ? "#1E6B34" : c.sep, backgroundColor: on ? "rgba(30,107,52,0.06)" : "transparent" }]}>
                  <View style={[st.offerIcon, { backgroundColor: "rgba(30,107,52,0.12)" }]}>
                    <Ionicons name={o.method === "card" ? "card-outline" : "phone-portrait-outline"} size={18} color="#1E6B34" />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <Text style={{ color: c.label, fontWeight: "700" }}>{o.bank}</Text>
                      {o.sample && <Text style={[st.sample, { color: c.label2, borderColor: c.sep }]}>Sample</Text>}
                    </View>
                    <Text style={{ color: c.label, fontSize: 13 }}>{o.title}</Text>
                    <Text style={{ color: c.label2, fontSize: 12 }}>{offerSummary(o, inr)}</Text>
                    {on && !ok && (
                      <Text style={{ color: "#B54708", fontSize: 12, marginTop: 2 }}>
                        {o.method !== pay ? `Pay by ${o.method === "card" ? "card" : "UPI"} to use this offer.` : `Add ${inr(short)} more to use this offer.`}
                      </Text>
                    )}
                    {o.terms ? <Text style={{ color: c.label2, fontSize: 11 }}>{o.terms}</Text> : null}
                  </View>
                  <Text style={{ color: on ? "#1E6B34" : c.label, fontWeight: "800", fontSize: 13 }}>{on ? (ok ? "Applied" : "Selected") : "Apply"}</Text>
                </Pressable>
              );
            })}
            <Text style={{ color: c.label2, fontSize: 11, marginTop: 2 }}>The bank discount is confirmed by PayU when you pay.</Text>
          </Section>
        )}

        <Section title="ORDER SUMMARY" c={c}>
          <View style={st.gstToggle}>
            <View><Text style={{ color: c.label, fontWeight: "600" }}>Add 18% GST</Text><Text style={{ color: c.label2, fontSize: 12 }}>GST invoice</Text></View>
            <Switch value={gstOn} onValueChange={toggleGst} trackColor={{ true: "#1E6B34" }} />
          </View>
          <Row label={`Subtotal (${count}) before GST`} val={inr(sub)} />
          <Row label={gstOn ? "GST (18%)" : "GST (not added)"} val={gstOn ? inr(gst) : "—"} />
          <Row label="Delivery" val={fee ? inr(fee) : "Free"} />
          {discount > 0 && offer && (
            <View style={st.sumRow}>
              <Text style={{ color: "#1E6B34" }}>Bank offer · {offer.bank}</Text>
              <Text style={{ color: "#1E6B34", fontWeight: "700" }}>−{inr(discount)}</Text>
            </View>
          )}
          <View style={[st.div, { backgroundColor: c.sep }]} />
          <Row label="Total payable" val={inr(total)} bold />
        </Section>
      </ScrollView>

      <View style={[st.bar, { backgroundColor: c.bg, borderColor: c.sep }]}>
        <Pressable disabled={busy || !cart.length} style={[st.cta, { backgroundColor: c.accent, opacity: busy || !cart.length ? 0.5 : 1 }]} onPress={place}>
          {busy ? <ActivityIndicator color={c.accentFg} /> :
            <Text style={{ color: c.accentFg, fontWeight: "700", fontSize: 16 }}>
              {pay === "cod" ? "Place order" : `Pay ${inr(total)}`}
            </Text>}
        </Pressable>
      </View>
    </View>
  );
}

function Section({ title, c, children }: any) {
  return (
    <View>
      <Text style={{ color: c.label2, fontSize: 12, fontWeight: "700", letterSpacing: 0.5, marginBottom: 8 }}>{title}</Text>
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>{children}</View>
    </View>
  );
}
const st = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  opt: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1.5, borderRadius: 12, padding: 12 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  dot: { width: 10, height: 10, borderRadius: 5 },
  gstToggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 6 },
  sumRow: { flexDirection: "row", justifyContent: "space-between" },
  div: { height: 1, marginVertical: 4 },
  offer: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1.5, borderRadius: 12, padding: 12 },
  offerIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  sample: { fontSize: 10, fontWeight: "700", borderWidth: 1, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1, overflow: "hidden" },
  bar: { padding: 16, paddingBottom: 28, borderTopWidth: 1 },
  cta: { borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 16 },
});
