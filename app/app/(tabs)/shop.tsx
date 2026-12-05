import { useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, Pressable, TextInput, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import Header, { HEADER_H } from "../../components/Header";
import ProductCard, { Product } from "../../components/ProductCard";

const MATERIALS = ["All", "PLA+", "PETG", "TPU", "Nylon", "ABS", "rPLA"];

export default function Shop() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [mat, setMat] = useState("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: p } = await supabase
        .from("products")
        .select("id,name,material,price,regular_price,image_url")
        .eq("category", "filament")
        .order("name");
      const { data: s } = await supabase.from("stock").select("product_id,quantity");
      setProducts((p as any) ?? []);
      setStock(Object.fromEntries((s ?? []).map((r: any) => [r.product_id, r.quantity])));
      setLoading(false);
    })();
    const ch = supabase.channel("stock")
      .on("postgres_changes", { event: "*", schema: "public", table: "stock" },
        (payload: any) => setStock((prev) => ({ ...prev, [payload.new.product_id]: payload.new.quantity })))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) return products.filter((p) => (p.name + " " + (p.material ?? "")).toLowerCase().includes(q));
    return mat === "All" ? products : products.filter((p) => p.material === mat);
  }, [products, mat, query]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color={c.label} />
      ) : (
        <FlatList
          data={list}
          numColumns={2}
          keyExtractor={(p) => p.id}
          columnWrapperStyle={{ gap: 12, paddingHorizontal: 18 }}
          contentContainerStyle={{ paddingTop: insets.top + HEADER_H, paddingBottom: 110, rowGap: 18 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: 18, gap: 14, marginBottom: 4 }}>
              <Text style={[styles.title, { color: c.label }]}>Shop</Text>
              <View style={[styles.search, { backgroundColor: c.fill }]}>
                <Ionicons name="search" size={18} color={c.label2} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search filaments…"
                  placeholderTextColor={c.label2}
                  style={[styles.input, { color: c.label }]}
                />
                {query.length > 0 && (
                  <Pressable hitSlop={8} onPress={() => setQuery("")}>
                    <Ionicons name="close-circle" size={18} color={c.label2} />
                  </Pressable>
                )}
              </View>
              {query.length === 0 && (
                <FlatList
                  horizontal
                  data={MATERIALS}
                  keyExtractor={(m) => m}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                  renderItem={({ item }) => {
                    const on = mat === item;
                    return (
                      <Pressable onPress={() => setMat(item)} style={[styles.chip, { backgroundColor: on ? c.chipOn : c.fill }]}>
                        <Text style={{ color: on ? c.chipOnFg : c.label, fontWeight: "600", fontSize: 14 }}>{item}</Text>
                      </Pressable>
                    );
                  }}
                />
              )}
              <Text style={{ color: c.label2, fontSize: 13 }}>
                {list.length} {list.length === 1 ? "product" : "products"}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ flex: 1 }}>
              <ProductCard p={item} stock={stock[item.id]} />
            </View>
          )}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 60, gap: 8 }}>
              <Ionicons name="search" size={38} color={c.label2} />
              <Text style={{ color: c.label, fontWeight: "600", fontSize: 17 }}>No matches</Text>
              <Text style={{ color: c.label2 }}>Try another keyword.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 46, borderRadius: 13, paddingHorizontal: 12 },
  input: { flex: 1, fontSize: 16, padding: 0 },
  chip: { height: 36, paddingHorizontal: 16, borderRadius: 999, alignItems: "center", justifyContent: "center" },
});
