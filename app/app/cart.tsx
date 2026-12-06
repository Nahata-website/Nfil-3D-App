import { View, Text, Image, Pressable, FlatList, StyleSheet } from "react-native";
import { useRouter, Stack } from "expo-router";
import { inr } from "../lib/supabase";
import { useStore, setQty, removeLine, cartCount } from "../lib/store";
import { useColors } from "../lib/theme";

export default function Cart() {
  const router = useRouter();
  const c = useColors();
  const cart = useStore((s) => s.cart);
  const sub = cart.reduce((total, item) => total + item.price * item.qty, 0);
  const count = useStore(cartCount);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Cart", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      {cart.length === 0 ? (
        <View style={st.empty}>
          <Text style={{ color: c.label2, fontSize: 16 }}>Your cart is empty</Text>
          <Pressable style={[st.browse, { backgroundColor: c.accent }]} onPress={() => router.replace("/(tabs)/shop")}>
            <Text style={{ color: c.accentFg, fontWeight: "700" }}>Browse products</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={cart} keyExtractor={(l) => l.id}
            contentContainerStyle={{ padding: 16, gap: 12 }}
            renderItem={({ item }) => (
              <View style={[st.row, { backgroundColor: c.card, borderColor: c.sep }]}>
                <View style={[st.ph, { backgroundColor: c.ph }]}>
                  <Image source={{ uri: item.image_url }} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={[st.name, { color: c.label }]}>{item.name}</Text>
                  <Text style={[st.price, { color: c.label }]}>{inr(item.price * item.qty)}</Text>
                  <View style={st.qtyRow}>
                    <Pressable onPress={() => setQty(item.id, -1)} hitSlop={8}><Text style={[st.qbtn, { color: c.label }]}>−</Text></Pressable>
                    <Text style={[st.qn, { color: c.label }]}>{item.qty}</Text>
                    <Pressable onPress={() => setQty(item.id, 1)} hitSlop={8}><Text style={[st.qbtn, { color: c.label }]}>+</Text></Pressable>
                    <Pressable onPress={() => removeLine(item.id)} hitSlop={8} style={{ marginLeft: "auto" }}>
                      <Text style={{ color: c.bad, fontSize: 13 }}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            )} />
          <View style={[st.bar, { backgroundColor: c.bg, borderColor: c.sep }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
              <Text style={{ color: c.label2 }}>Subtotal ({count}) incl. GST</Text>
              <Text style={{ color: c.label, fontWeight: "700" }}>{inr(sub)}</Text>
            </View>
            <Pressable style={[st.cta, { backgroundColor: c.accent }]} onPress={() => router.push("/checkout")}>
              <Text style={{ color: c.accentFg, fontWeight: "700", fontSize: 16 }}>Checkout</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}
const st = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  browse: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 },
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
