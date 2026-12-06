import { FlatList, Pressable, Text, View, ActivityIndicator } from "react-native";
import { Stack, useRouter } from "expo-router";
import { useCatalog } from "../lib/catalog";
import { useStore } from "../lib/store";
import { useColors } from "../lib/theme";
import ProductCard from "../components/ProductCard";

export default function Saved() {
  const colors = useColors();
  const router = useRouter();
  const ids = useStore(state => state.savedP);
  const { products, stock, loading, error, retry } = useCatalog();
  const saved = products.filter(product => ids.includes(product.id));
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Saved products", headerStyle: { backgroundColor: colors.bg }, headerTintColor: colors.label }} />
      {ids.length > 0 && loading ? <ActivityIndicator accessibilityLabel="Loading saved products" color={colors.label} style={{ flex: 1 }} /> :
        <FlatList data={saved} numColumns={2} keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16, gap: 16 }} columnWrapperStyle={{ gap: 12 }}
          renderItem={({ item }) => <ProductCard p={item} stock={stock[item.id]} />}
          ListEmptyComponent={<View style={{ paddingVertical: 40, gap: 16, alignItems: "center" }}>
            <Text style={{ color: colors.label }}>{ids.length && error ? "Your saved products couldn’t load." : ids.length ? "These products are currently unavailable." : "Tap a heart on a product to save it here."}</Text>
            <Pressable accessibilityRole="button" onPress={ids.length && error ? retry : () => router.push("/shop")}>
              <Text style={{ color: colors.label, fontWeight: "700" }}>{ids.length && error ? "Retry" : "Browse products"}</Text>
            </Pressable>
          </View>} />}
    </View>
  );
}
