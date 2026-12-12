import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable, Linking } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { supabase, inr } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import { clearCart } from "../../lib/store";

type Order = {
  id: string; order_no: string; created_at: string; status: string; payment_mode: string;
  subtotal_excl_gst: number; gst_amount: number; delivery_fee: number; total: number; gst_included: boolean;
  tracking_url?: string | null; awb_number?: string | null;
};
type Item = { id: string; name: string; price: number; quantity: number };

const STEPS = ["pending", "paid", "packed", "shipped", "delivered"];

export default function OrderDetail() {
  const { id, payment } = useLocalSearchParams<{ id: string; payment?: string }>();
  const c = useColors();
  const [o, setO] = useState<Order | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  // Back from Cashfree checkout with a confirmed payment: empty the local cart.
  useEffect(() => {
    // Only when arriving straight from checkout (payment param), never when browsing old orders.
    if (payment && (payment === "success" || o?.status === "paid")) clearCart();
  }, [payment, o?.status]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("orders").select("*").eq("id", id).single();
      setO(data);
      const { data: it } = await supabase.from("order_items").select("id,name,price,quantity").eq("order_id", id);
      setItems((it as any) ?? []);
      setLoading(false);
    })();

    const ch = supabase
      .channel(`order:${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${id}` },
        (payload) => setO((prev) => (prev ? { ...prev, ...(payload.new as Order) } : (payload.new as Order)))
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(ch);
    };
  }, [id]);

  if (loading) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator style={{ flex: 1 }} color={c.label} /></View>;
  if (!o) return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" }}>
      <Stack.Screen options={{ headerShown: true, title: "Order", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <Text style={{ color: c.label2 }}>Order not found.</Text>
    </View>
  );

  const cod = o.payment_mode === "cod";
  const effSteps = cod ? ["cod_confirmed", "packed", "shipped", "delivered"] : STEPS;
  const curIdx = Math.max(0, effSteps.indexOf(o.status));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: o.order_no ?? "#" + o.id.slice(0, 8), headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18 }}>
        <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Text style={{ color: c.label, fontWeight: "700", fontSize: 16 }}>{o.order_no ?? "#" + o.id.slice(0, 8)}</Text>
          <Text style={{ color: c.label2, fontSize: 13, marginTop: 2 }}>
            {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {o.payment_mode.toUpperCase()}
          </Text>
          <View style={{ marginTop: 14, gap: 12 }}>
            {effSteps.map((s, idx) => (
              <View key={s} style={st.stepRow}>
                <View style={[st.stepDot, { backgroundColor: idx <= curIdx ? c.good : c.sep }]}>
                  {idx <= curIdx && <View style={st.stepInner} />}
                </View>
                <Text style={{ color: idx <= curIdx ? c.label : c.label2, fontWeight: idx === curIdx ? "700" : "500", textTransform: "capitalize" }}>
                  {s.replace(/_/g, " ")}
                </Text>
              </View>
            ))}
          </View>
          {(o.awb_number || o.tracking_url) && (
            <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: c.label2, fontSize: 12 }}>
                {o.awb_number ? `AWB: ${o.awb_number}` : "Shipment Tracking"}
              </Text>
              {o.tracking_url && (
                <Pressable onPress={() => Linking.openURL(o.tracking_url!)}>
                  <Text style={{ color: c.accent, fontWeight: "700", fontSize: 13 }}>Track Package →</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        <View>
          <Text style={[st.hd, { color: c.label2 }]}>ITEMS</Text>
          <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep, gap: 10 }]}>
            {items.map((it) => (
              <View key={it.id} style={st.itemRow}>
                <Text style={{ color: c.label, flex: 1 }} numberOfLines={2}>{it.name}  ×{it.quantity}</Text>
                <Text style={{ color: c.label, fontWeight: "600" }}>{inr(it.price * it.quantity)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View>
          <Text style={[st.hd, { color: c.label2 }]}>PAYMENT</Text>
          <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep, gap: 8 }]}>
            <Row c={c} k="Subtotal (excl. GST)" v={inr(o.subtotal_excl_gst)} />
            <Row c={c} k={o.gst_included ? "GST (18%)" : "GST"} v={o.gst_included ? inr(o.gst_amount) : "—"} />
            <Row c={c} k="Delivery" v={o.delivery_fee ? inr(o.delivery_fee) : "Free"} />
            <View style={[st.div, { backgroundColor: c.sep }]} />
            <Row c={c} k="Total" v={inr(o.total)} bold />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Row({ c, k, v, bold }: any) {
  return (
    <View style={st.itemRow}>
      <Text style={{ color: bold ? c.label : c.label2, fontWeight: bold ? "700" : "400" }}>{k}</Text>
      <Text style={{ color: c.label, fontWeight: bold ? "800" : "600" }}>{v}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 16 },
  hd: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, marginBottom: 8 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepDot: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  stepInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff" },
  itemRow: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  div: { height: 1, marginVertical: 4 },
});
