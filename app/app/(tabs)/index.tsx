import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import Header, { HEADER_H } from "../../components/Header";
import HeroCarousel from "../../components/HeroCarousel";
import ProductCard, { Product } from "../../components/ProductCard";

const CATS: { label: string; icon: any; cat: string }[] = [
  { label: "Filaments", icon: "color-filter-outline", cat: "filament" },
  { label: "Printers", icon: "print-outline", cat: "printer" },
  { label: "3D Pens", icon: "brush-outline", cat: "pen" },
];

export default function Home() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: p } = await supabase
        .from("products")
        .select("id,name,material,price,regular_price,image_url,category")
        .order("name");
      const { data: s } = await supabase.from("stock").select("product_id,quantity");
      setProducts((p as any) ?? []);
      setStock(Object.fromEntries((s ?? []).map((r: any) => [r.product_id, r.quantity])));
      setLoading(false);
    })();
  }, []);

  const deals = products.filter((p) => p.regular_price && p.regular_price > p.price).slice(0, 6);
  const filaments = products.slice(0, 6);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color={c.label} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 10, paddingHorizontal: 18, paddingBottom: 32, gap: 22 }}
        >
          <HeroCarousel />

          <View style={styles.cats}>
            {CATS.map((cat) => (
              <Pressable key={cat.label} style={styles.cat} onPress={() => router.push({ pathname: "/shop", params: { cat: cat.cat } })}>
                <View style={[styles.catIcon, { backgroundColor: c.card }]}>
                  <Ionicons name={cat.icon} size={24} color="#E0A400" />
                </View>
                <Text style={[styles.catLabel, { color: c.label }]}>{cat.label}</Text>
              </Pressable>
            ))}
          </View>

          {deals.length > 0 && (
            <Section title="Best deals" onMore={() => router.push("/shop")} c={c}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 4 }}>
                {deals.map((p) => (
                  <View key={p.id} style={{ width: 150 }}>
                    <ProductCard p={p} stock={stock[p.id]} />
                  </View>
                ))}
              </ScrollView>
            </Section>
          )}

          <Section title="Popular filaments" onMore={() => router.push("/shop")} c={c}>
            <View style={styles.grid}>
              {filaments.map((p) => (
                <View key={p.id} style={{ width: "48%" }}>
                  <ProductCard p={p} stock={stock[p.id]} />
                </View>
              ))}
            </View>
          </Section>
        </ScrollView>
      )}
    </View>
  );
}

function Section({ title, onMore, c, children }: any) {
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.secHd}>
        <Text style={[styles.secTitle, { color: c.label }]}>{title}</Text>
        <Pressable onPress={onMore} hitSlop={8}>
          <Text style={{ color: c.label2, fontWeight: "600", fontSize: 14 }}>See all</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cats: { flexDirection: "row", gap: 10 },
  cat: { flex: 1, alignItems: "center", gap: 8 },
  catIcon: {
    width: 56, height: 56, borderRadius: 17, alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
  catLabel: { fontSize: 12, fontWeight: "600" },
  secHd: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  secTitle: { fontSize: 20, fontWeight: "700", letterSpacing: -0.2 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18 },
});
