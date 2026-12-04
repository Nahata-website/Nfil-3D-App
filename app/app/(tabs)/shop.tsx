import { useEffect, useState } from "react";
import { View, Text, FlatList, Image, StyleSheet, ActivityIndicator } from "react-native";
import { supabase, inr, exGst } from "../../lib/supabase";

type Product = { id: string; name: string; material: string; price: number; regular_price: number | null; image_url: string };
type Stock = Record<string, number>;

const MATERIALS = ["All", "PLA+", "PETG", "TPU", "Nylon", "ABS", "rPLA"];

export default function Shop() {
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

    // LIVE stock: update instantly when the website or another buyer changes it
    const ch = supabase
      .channel("stock")
      .on("postgres_changes", { event: "*", schema: "public", table: "stock" },
        (payload: any) => setStock((prev) => ({ ...prev, [payload.new.product_id]: payload.new.quantity })))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  if (loading) return <ActivityIndicator style={{ flex: 1 }} />;
  const list = mat === "All" ? products : products.filter((p) => p.material === mat);

  return (
    <View style={s.wrap}>
      <Text style={s.title}>Shop</Text>
      <FlatList horizontal showsHorizontalScrollIndicator={false} data={MATERIALS} keyExtractor={(m) => m}
        style={{ flexGrow: 0, marginBottom: 8 }}
        renderItem={({ item }) => (
          <Text onPress={() => setMat(item)} style={[s.chip, mat === item && s.chipOn]}>{item}</Text>
        )} />
      <FlatList
        data={list} numColumns={2} keyExtractor={(p) => p.id} columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        renderItem={({ item }) => {
          const q = stock[item.id] ?? 0;
          return (
            <View style={s.card}>
              <View style={s.ph}><Image source={{ uri: item.image_url }} style={s.img} resizeMode="contain" /></View>
              <Text numberOfLines={2} style={s.name}>{item.name}</Text>
              <Text style={s.price}>{inr(exGst(item.price))} <Text style={s.excl}>excl. GST</Text></Text>
              <Text style={[s.stock, q === 0 && s.out]}>{q > 0 ? `${q} in stock` : "Out of stock"}</Text>
            </View>
          );
        }} />
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#fff", padding: 16, paddingTop: 56 },
  title: { fontSize: 28, fontWeight: "800", marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: "#E3E3E6", marginRight: 8, overflow: "hidden" },
  chipOn: { backgroundColor: "#000", color: "#fff", borderColor: "#000" },
  card: { flex: 1, backgroundColor: "#fff", borderRadius: 18, borderWidth: 1, borderColor: "#EEE", padding: 10 },
  ph: { backgroundColor: "#F2F2F7", borderRadius: 12, height: 140, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  img: { width: "100%", height: "100%" },
  name: { fontWeight: "600", fontSize: 13, minHeight: 34 },
  price: { fontWeight: "700", marginTop: 4 },
  excl: { fontWeight: "400", fontSize: 11, color: "#9A9AA0" },
  stock: { fontSize: 11, color: "#1E9E4A", marginTop: 2 },
  out: { color: "#C0392B" },
});
