import { useState } from "react";
import { View, Text, Image, Pressable, FlatList, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, Stack } from "expo-router";
import { inr, exGst } from "../lib/supabase";
import { useStore, addToCart, setQty, removeLine, exSubtotal, cartCount } from "../lib/store";
import { useColors } from "../lib/theme";

const FREE_EXPRESS_AT = 1999;

export default function Cart() {
  const router = useRouter();
  const c = useColors();
  const cart = useStore((s) => s.cart);
  const sub = useStore(exSubtotal);
  const count = useStore(cartCount);
  const [removed, setRemoved] = useState<any>(null);

  const gst = Math.round(sub * 0.18);
  const total = sub + gst;
  const pct = Math.min(100, Math.round((sub / FREE_EXPRESS_AT) * 100));
  const remaining = Math.max(0, FREE_EXPRESS_AT - sub);

  const handleRemove = (item: any) => {
    setRemoved(item);
    removeLine(item.id);
  };

  const handleUndo = () => {
    if (!removed) return;
    addToCart({ id: removed.id, name: removed.name, image_url: removed.image_url, price: removed.price }, removed.qty || 1);
    setRemoved(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: `Cart${count ? ` (${count})` : ""}`, headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      {cart.length === 0 ? (
        <View style={st.empty}>
          <Ionicons name="cart-outline" size={44} color={c.label2} />
          <Text style={{ color: c.label, fontSize: 18, fontWeight: "700" }}>Your cart is empty</Text>
          <Text style={{ color: c.label2, fontSize: 13 }}>Add filaments, 3D printers, or 3D pens to get started.</Text>
          {removed && (
            <Pressable onPress={handleUndo} style={[st.undoPill, { backgroundColor: c.fill }]}>
              <Ionicons name="arrow-undo" size={15} color={c.label} />
              <Text style={{ color: c.label, fontWeight: "700", fontSize: 13 }}>Undo remove "{removed.name}"</Text>
            </Pressable>
          )}
          <Pressable style={[st.browse, { backgroundColor: c.accent }]} onPress={() => router.replace("/(tabs)/shop")}>
            <Text style={{ color: c.accentFg, fontWeight: "800" }}>Browse products</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={cart} keyExtractor={(l) => l.id}
            contentContainerStyle={{ padding: 16, gap: 12, maxWidth: 720, width: "100%", alignSelf: "center" }}
            ListHeaderComponent={
              <View style={[st.goalCard, { backgroundColor: c.card, borderColor: c.sep }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name={remaining === 0 ? "checkmark-circle" : "rocket-outline"} size={18} color={remaining === 0 ? "#10B981" : "#F59E0B"} />
                  <Text style={{ color: c.label, fontSize: 13, fontWeight: "700", flex: 1 }}>
                    {remaining === 0
                      ? "Unlocked: Free Express Dispatch & 2× N-Coins!"
                      : `Add ${inr(remaining)} more for Free Express Dispatch + 2× N-Coins`}
                  </Text>
                </View>
                <View style={[st.track, { backgroundColor: c.fill }]}>
                  <View style={[st.fill, { width: `${pct}%`, backgroundColor: remaining === 0 ? "#10B981" : c.accent }]} />
                </View>
              </View>
            }
            renderItem={({ item }) => (
              <View style={[st.row, { backgroundColor: c.card, borderColor: c.sep }]}>
                <View style={[st.ph, { backgroundColor: c.ph }]}>
                  <Image source={{ uri: item.image_url }} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={[st.name, { color: c.label }]}>{item.name}</Text>
                  <Text style={[st.price, { color: c.label }]}>{inr(exGst(item.price) * item.qty)}</Text>
                  <View style={st.qtyRow}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Decrease quantity" onPress={() => setQty(item.id, -1)} hitSlop={10}><Text style={[st.qbtn, { color: c.label }]}>−</Text></Pressable>
                    <Text style={[st.qn, { color: c.label }]}>{item.qty}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Increase quantity" onPress={() => setQty(item.id, 1)} hitSlop={10}><Text style={[st.qbtn, { color: c.label }]}>+</Text></Pressable>
                    <Pressable onPress={() => handleRemove(item)} hitSlop={10} style={{ marginLeft: "auto" }}>
                      <Text style={{ color: c.bad, fontSize: 13, fontWeight: "600" }}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            )} />
          {removed && (
            <Pressable onPress={handleUndo} style={[st.undoBar, { backgroundColor: "#141418" }]}>
              <Text numberOfLines={1} style={{ color: "#fff", fontSize: 13, flex: 1 }}>Removed {removed.name}</Text>
              <Text style={{ color: "#F7D347", fontSize: 13, fontWeight: "800" }}>UNDO</Text>
            </Pressable>
          )}
          <View style={[st.bar, { backgroundColor: c.bg, borderColor: c.sep }]}>
            <View style={{ maxWidth: 720, width: "100%", alignSelf: "center", gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.label2, fontSize: 13 }}>Subtotal ({count} items)</Text>
                <Text style={{ color: c.label, fontWeight: "600", fontSize: 13 }}>{inr(sub)}</Text>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.label2, fontSize: 13 }}>Est. GST (18%)</Text>
                <Text style={{ color: c.label, fontWeight: "600", fontSize: 13 }}>{inr(gst)}</Text>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4, marginBottom: 10 }}>
                <Text style={{ color: c.label, fontWeight: "800", fontSize: 16 }}>Total (incl. GST)</Text>
                <Text style={{ color: c.label, fontWeight: "900", fontSize: 17 }}>{inr(total)}</Text>
              </View>
              <Pressable style={[st.cta, { backgroundColor: c.accent }]} onPress={() => router.push("/checkout")}>
                <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 16 }}>Proceed to Checkout</Text>
              </Pressable>
            </View>
          </View>
        </>
      )}
    </View>
  );
}
const st = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 24 },
  browse: { paddingHorizontal: 22, paddingVertical: 13, borderRadius: 14, marginTop: 4 },
  goalCard: { padding: 13, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, gap: 8 },
  track: { height: 7, borderRadius: 999, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999 },
  undoPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  undoBar: { marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  row: { flexDirection: "row", gap: 12, borderWidth: 1, borderRadius: 16, padding: 10 },
  ph: { width: 72, height: 72, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  name: { fontWeight: "600", fontSize: 13 },
  price: { fontWeight: "700", marginTop: 4 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 8 },
  qbtn: { fontSize: 20, fontWeight: "600", width: 20, textAlign: "center" },
  qn: { fontSize: 15, fontWeight: "700", minWidth: 18, textAlign: "center" },
  bar: { padding: 16, paddingBottom: 28, borderTopWidth: 1 },
  cta: { borderRadius: 14, alignItems: "center", paddingVertical: 16 },
});
