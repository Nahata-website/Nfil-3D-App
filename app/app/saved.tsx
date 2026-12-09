import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useColors } from "../lib/theme";
import { useStore, toggleSaved, addToCart, clearSaved } from "../lib/store";
import { fetchCatalog } from "../lib/catalog";
import { Product } from "../components/ProductCard";

export default function SavedScreen() {
  const c = useColors();
  const router = useRouter();
  const savedIds = useStore((s) => s.savedP);
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchCatalog((cached) => {
      if (!alive) return;
      setProducts(cached.products);
      setStock(cached.stock);
      setLoading(false);
    }).then((fresh) => {
      if (!alive) return;
      setProducts(fresh.products);
      setStock(fresh.stock);
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const items = products.filter((p) => savedIds.includes(p.id));

  const onAdd = (p: Product) => {
    addToCart({ id: p.id, name: p.name, price: p.price, image: p.image_url ?? undefined });
    setAddedId(p.id);
    setTimeout(() => setAddedId((cur) => (cur === p.id ? null : cur)), 1200);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: `Saved (${savedIds.length})`,
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.label,
          headerRight: () =>
            savedIds.length > 0 ? (
              <Pressable onPress={clearSaved} hitSlop={8} style={{ paddingHorizontal: 8 }}>
                <Text style={{ color: c.bad, fontWeight: "700", fontSize: 14 }}>Clear all</Text>
              </Pressable>
            ) : null,
        }}
      />

      {loading && items.length === 0 ? (
        <ActivityIndicator style={{ flex: 1 }} color={c.label} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 16, gap: 12, maxWidth: 720, width: "100%", alignSelf: "center", flexGrow: 1 }}
          renderItem={({ item }) => {
            const inStock = (stock[item.id] ?? 1) > 0;
            const justAdded = addedId === item.id;
            return (
              <Pressable
                onPress={() => router.push(`/product/${item.id}`)}
                style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}
              >
                <Image
                  source={item.image_url ? { uri: item.image_url } : undefined}
                  style={[st.thumb, { backgroundColor: c.fill }]}
                  contentFit="cover"
                />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text numberOfLines={2} style={{ color: c.label, fontSize: 15, fontWeight: "700" }}>{item.name}</Text>
                  <Text style={{ color: c.label, fontSize: 15, fontWeight: "800" }}>
                    ₹{item.price.toLocaleString("en-IN")}
                    {item.material ? <Text style={{ color: c.label2, fontWeight: "500" }}> · {item.material}</Text> : null}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
                    <Pressable
                      onPress={() => onAdd(item)}
                      disabled={!inStock}
                      style={[st.btn, { backgroundColor: justAdded ? "#10B981" : inStock ? c.accent : c.fill }]}
                    >
                      <Ionicons name={justAdded ? "checkmark" : "cart-outline"} size={14} color={justAdded ? "#fff" : "#111"} />
                      <Text style={{ color: justAdded ? "#fff" : "#111", fontSize: 12, fontWeight: "800" }}>
                        {justAdded ? "Added" : inStock ? "Add to cart" : "Out of stock"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => toggleSaved("P", item.id)}
                      hitSlop={8}
                      accessibilityLabel="Remove from saved"
                      style={[st.rmBtn, { backgroundColor: c.fill }]}
                    >
                      <Ionicons name="heart-dislike-outline" size={16} color={c.bad} />
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={st.empty}>
              <View style={[st.emptyIcon, { backgroundColor: c.fill }]}>
                <Ionicons name="heart-outline" size={32} color={c.label2} />
              </View>
              <Text style={{ color: c.label, fontSize: 18, fontWeight: "800" }}>No saved items yet</Text>
              <Text style={{ color: c.label2, fontSize: 14, textAlign: "center", maxWidth: 280 }}>
                Tap the heart icon on any filament, 3D printer, or 3D pen to save it here for quick checkout.
              </Text>
              <Pressable onPress={() => router.push("/(tabs)/shop")} style={[st.shopBtn, { backgroundColor: c.accent }]}>
                <Text style={{ color: "#111", fontWeight: "800", fontSize: 15 }}>Browse Shop</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  card: { flexDirection: "row", gap: 12, padding: 12, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, alignItems: "center" },
  thumb: { width: 82, height: 82, borderRadius: 12 },
  btn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  rmBtn: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, gap: 10, paddingVertical: 60 },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  shopBtn: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 14 },
});
