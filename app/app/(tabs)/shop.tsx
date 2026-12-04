import { useEffect, useState } from "react";
import { View, Text, FlatList, Image, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { supabase, inr, exGst } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import { useStore, cartCount } from "../../lib/store";

type Product = { id: string; name: string; material: string; price: number; regular_price: number | null; image_url: string };
type Stock = Record<string, number>;

const MATERIALS = ["All", "PLA+", "PETG", "TPU", "Nylon", "ABS", "rPLA"];

export default function Shop() {
  const router = useRouter();
  const c = useColors();
  const count = useStore(cartCount);
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Stock>({});
  const [mat, setMat] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: p } = await supabase.from("products").select("*").eq("category", "filament").order("name");
      const { data: s } = await supabase.from("stock").select("product_id,quantity");
      setProducts(p ?? []);
      setStock(Object.fromEntries((s ?? []).map((r: any) => [r.product_id, r.quantity])));
      setLoading(false);
    })();
    // LIVE stock: updates instantly when the website or another buyer changes it
    const ch = supabase.channel("stock")
      .on("postgres_changes", { event: "*", schema: "public", table: "stock" },
        (payload: any) => setStock((prev) => ({ ...prev, [payload.new.product_id]: payload.new.quantity })))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  if (loading) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator style={{ flex: 1 }} color={c.label} /></View>;
  const list = mat === "All" ? products : products.filter((p) => p.material === mat);

  return (
    <View style={[s.wrap, { backgroundColor: c.bg }]}>
      <View style={s.head}>
        <Text style={[s.title, { color: c.label }]}>Shop</Text>
        <Pressable onPress={() => router.push("/cart")} hitSlop={10}>
          <Text style={{ fontSize: 22 }}>🛒</Text>
          {count > 0 && <View style={[s.badge, { backgroundColor: c.bad }]}><Text style={s.badgeT}>{count}</Text></View>}
        </Pressable>
      </View>
      <FlatList horizontal showsHorizontalScrollIndicator={false} data={MATERIALS} keyExtractor={(m) => m}
        style={{ flexGrow: 0, marginBottom: 8 }}
        renderItem={({ item }) => (
          <Text onPress={() => setMat(item)}
            style={[s.chip, { borderColor: c.sep, color: c.label }, mat === item && { backgroundColor: c.chipOn, color: c.chipOnFg, borderColor: c.chipOn }]}>
            {item}
          </Text>
        )} />
      <FlatList
        data={list} numColumns={2} keyExtractor={(p) => p.id} columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        renderItem={({ item }) => {
          const q = stock[item.id] ?? 0;
          return (
            <Pressable style={[s.card, { backgroundColor: c.card, borderColor: c.sep }]} onPress={() => router.push(`/product/${item.id}`)}>
              <View style={[s.ph, { backgroundColor: c.ph }]}><Image source={{ uri: item.image_url }} style={s.img} resizeMode="contain" /></View>
              <Text numberOfLines={2} style={[s.name, { color: c.label }]}>{item.name}</Text>
              <Text style={[s.price, { color: c.label }]}>{inr(exGst(item.price))} <Text style={[s.excl, { color: c.label2 }]}>excl. GST</Text></Text>
              <Text style={[s.stock, { color: q === 0 ? c.bad : c.good }]}>{q > 0 ? `${q} in stock` : "Out of stock"}</Text>
            </Pressable>
          );
        }} />
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16, paddingTop: 56 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  title: { fontSize: 28, fontWeight: "800" },
  badge: { position: "absolute", top: -6, right: -8, minWidth: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeT: { color: "#fff", fontSize: 11, fontWeight: "700" },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, marginRight: 8, overflow: "hidden" },
  card: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 10 },
  ph: { borderRadius: 12, height: 140, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  img: { width: "100%", height: "100%" },
  name: { fontWeight: "600", fontSize: 13, minHeight: 34 },
  price: { fontWeight: "700", marginTop: 4 },
  excl: { fontWeight: "400", fontSize: 11 },
  stock: { fontSize: 11, marginTop: 2 },
});
