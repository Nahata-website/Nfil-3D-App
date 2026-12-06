import { useMemo, useState } from "react";
import { View, Text, FlatList, Pressable, TextInput, StyleSheet, ActivityIndicator, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CATEGORIES, normalizeCategory, productCategory, selectProducts, STORE_URL, useCatalog } from "../../lib/catalog";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useColors } from "../../lib/theme";
import Header, { HEADER_H } from "../../components/Header";
import ProductCard from "../../components/ProductCard";

export default function Shop() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { cat, mat = "All" } = useLocalSearchParams<{ cat?: string; mat?: string }>();
  const category = normalizeCategory(cat);
  const { products, stock, loading, error, retry } = useCatalog();
  const [query, setQuery] = useState("");
  const materials = useMemo(() => ["All", ...Array.from(new Set(products
    .filter((p) => productCategory(p) === "filament")
    .map((p) => p.material).filter((m): m is string => !!m))).sort()], [products]);
  const list = useMemo(() => selectProducts(products, category, mat, query), [products, category, mat, query]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color={c.label} />
      ) : error ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 14, padding: 24 }}>
          <Text style={{ color: c.label }}>The catalog couldn't load.</Text>
          <Pressable onPress={retry} accessibilityRole="button"><Text style={{ color: c.label, fontWeight: "700" }}>Retry</Text></Pressable>
          <Pressable onPress={() => void Linking.openURL(STORE_URL)} accessibilityRole="link"><Text style={{ color: c.label2 }}>Shop at nfil3d.com</Text></Pressable>
        </View>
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
              <FlatList horizontal data={CATEGORIES} keyExtractor={(item) => item.id}
                showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}
                renderItem={({ item }) => {
                  const on = category === item.id;
                  return <Pressable accessibilityRole="button" accessibilityState={{ selected: on }}
                    onPress={() => { setQuery(""); router.setParams({ cat: item.id, mat: "All" }); }}
                    style={[styles.chip, { backgroundColor: on ? c.chipOn : c.fill }]}>
                    <Text style={{ color: on ? c.chipOnFg : c.label, fontWeight: "600" }}>{item.label}</Text>
                  </Pressable>;
                }}
              />
              <View style={[styles.search, { backgroundColor: c.fill }]}>
                <Ionicons name="search" size={18} color={c.label2} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search products…"
                  accessibilityLabel="Search products"
                  placeholderTextColor={c.label2}
                  style={[styles.input, { color: c.label }]}
                />
                {query.length > 0 && (
                  <Pressable hitSlop={8} onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Clear search">
                    <Ionicons name="close-circle" size={18} color={c.label2} />
                  </Pressable>
                )}
              </View>
              {category === "filament" && materials.length > 1 && (
                <FlatList
                  horizontal
                  data={materials}
                  keyExtractor={(m) => m}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                  renderItem={({ item }) => {
                    const on = mat === item;
                    return (
                      <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => router.setParams({ mat: item })} style={[styles.chip, { backgroundColor: on ? c.chipOn : c.fill }]}>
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
              <Text style={{ color: c.label2 }}>Try another keyword or category.</Text>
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
