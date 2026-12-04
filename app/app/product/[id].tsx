import { useEffect, useState } from "react";
import { View, Text, Image, Pressable, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { supabase, inr, exGst } from "../../lib/supabase";
import { addToCart, useStore, cartCount } from "../../lib/store";
import { useColors } from "../../lib/theme";

type Product = { id: string; name: string; material: string; price: number; regular_price: number | null; image_url: string; category: string };

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const count = useStore(cartCount);
  const [p, setP] = useState<Product | null>(null);
  const [qty, setQty] = useState(0);
  const [added, setAdded] = useState(false);
  const [n, setN] = useState(1);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("products").select("*").eq("id", id).single();
      setP(data);
      const { data: st } = await supabase.from("stock").select("quantity").eq("product_id", id).single();
      setQty(st?.quantity ?? 0);
    })();
    const ch = supabase.channel("stock-" + id)
      .on("postgres_changes", { event: "*", schema: "public", table: "stock", filter: `product_id=eq.${id}` },
        (pl: any) => setQty(pl.new.quantity))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id]);

  if (!p) return <ActivityIndicator style={{ flex: 1 }} color={c.label} />;
  const out = qty <= 0;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={[st.ph, { backgroundColor: c.ph }]}>
          <Image source={{ uri: p.image_url }} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
        </View>
        <Text style={[st.name, { color: c.label }]}>{p.name}</Text>
        {!!p.material && <Text style={[st.mat, { color: c.label2 }]}>{p.material} · 1.75 mm</Text>}
        <View style={st.priceRow}>
          <Text style={[st.price, { color: c.label }]}>{inr(exGst(p.price))}</Text>
          {p.regular_price ? <Text style={[st.strike, { color: c.label2 }]}>{inr(exGst(p.regular_price))}</Text> : null}
        </View>
        <Text style={[st.excl, { color: c.label2 }]}>excl. GST · 18% added at checkout</Text>
        <Text style={[st.stock, { color: out ? c.bad : c.good }]}>{out ? "Out of stock" : `${qty} in stock`}</Text>

        <View style={[st.qtyRow, { borderColor: c.sep }]}>
          <Pressable onPress={() => setN(Math.max(1, n - 1))} hitSlop={10}><Text style={[st.qbtn, { color: c.label }]}>−</Text></Pressable>
          <Text style={[st.qn, { color: c.label }]}>{n}</Text>
          <Pressable onPress={() => setN(Math.min(qty || 99, n + 1))} hitSlop={10}><Text style={[st.qbtn, { color: c.label }]}>+</Text></Pressable>
        </View>
      </ScrollView>

      <View style={[st.bar, { backgroundColor: c.bg, borderColor: c.sep }]}>
        <Pressable disabled={out} style={[st.add, { borderColor: c.label, opacity: out ? 0.4 : 1 }]}
          onPress={() => { addToCart({ id: p.id, name: p.name, image_url: p.image_url, price: p.price }, n); setAdded(true); }}>
          <Text style={{ color: c.label, fontWeight: "700" }}>{added ? "Added ✓" : "Add to cart"}</Text>
        </Pressable>
        <Pressable disabled={out} style={[st.buy, { backgroundColor: c.accent, opacity: out ? 0.4 : 1 }]}
          onPress={() => { addToCart({ id: p.id, name: p.name, image_url: p.image_url, price: p.price }, n); router.push("/cart"); }}>
          <Text style={{ color: c.accentFg, fontWeight: "700" }}>Buy now</Text>
        </Pressable>
      </View>
    </View>
  );
}
const st = StyleSheet.create({
  ph: { borderRadius: 18, height: 300, alignItems: "center", justifyContent: "center", marginBottom: 16, padding: 20 },
  name: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  mat: { marginTop: 6, fontSize: 14 },
  priceRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, marginTop: 14 },
  price: { fontSize: 28, fontWeight: "800" },
  strike: { fontSize: 16, textDecorationLine: "line-through", marginBottom: 3 },
  excl: { fontSize: 12, marginTop: 2 },
  stock: { fontSize: 13, fontWeight: "600", marginTop: 10 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 22, alignSelf: "flex-start", borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8, marginTop: 20 },
  qbtn: { fontSize: 22, fontWeight: "600", width: 22, textAlign: "center" },
  qn: { fontSize: 17, fontWeight: "700", minWidth: 20, textAlign: "center" },
  bar: { flexDirection: "row", gap: 12, padding: 16, paddingBottom: 28, borderTopWidth: 1 },
  add: { flex: 1, borderWidth: 1.5, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 15 },
  buy: { flex: 1, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 15 },
});
