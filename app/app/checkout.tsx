import { useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, Switch, Alert, ActivityIndicator } from "react-native";
import { useRouter, Stack } from "expo-router";
import { inr } from "../lib/supabase";
import { useStore, exSubtotal, gstAmount, grandTotal, toggleGst, clearCart, cartCount } from "../lib/store";
import { useColors } from "../lib/theme";
import { createOrder, startPayU } from "../lib/checkout";
import { Ionicons } from "@expo/vector-icons";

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

  const fee = DELIVERY.find((d) => d.key === delivery)!.fee;
  const sub = useStore(exSubtotal);
  const gst = useStore(gstAmount);
  const total = useStore((s) => grandTotal(s, fee));

  async function place() {
    if (!cart.length) return;
    setBusy(true);
    try {
      const order = await createOrder({ cart, gstOn, deliveryFee: fee, payMethod: pay, address: ADDRESS });
      if (pay === "cod") {
        clearCart();
        router.replace({ pathname: "/success", params: { id: order.id, total: String(total), mode: "cod" } });
      } else {
        try { await startPayU(order.id); }
        catch (e: any) { Alert.alert("Payment", e.message ?? "Could not start payment"); }
      }
    } catch (e: any) {
      Alert.alert("Order failed", e.message ?? "Something went wrong");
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
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }}>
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

        <Section title="ORDER SUMMARY" c={c}>
          <View style={st.gstToggle}>
            <View><Text style={{ color: c.label, fontWeight: "600" }}>Add 18% GST</Text><Text style={{ color: c.label2, fontSize: 12 }}>GST invoice</Text></View>
            <Switch value={gstOn} onValueChange={toggleGst} trackColor={{ true: "#1E6B34" }} />
          </View>
          <Row label={`Subtotal (${count}) before GST`} val={inr(sub)} />
          <Row label={gstOn ? "GST (18%)" : "GST (not added)"} val={gstOn ? inr(gst) : "—"} />
          <Row label="Delivery" val={fee ? inr(fee) : "Free"} />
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
  bar: { padding: 16, paddingBottom: 28, borderTopWidth: 1 },
  cta: { borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 16 },
});
