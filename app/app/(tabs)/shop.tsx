import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, FlatList, Pressable, TextInput, RefreshControl, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { supabase } from "../../lib/supabase";
import { fetchSheetStock, sheetQty, withSheetStock } from "../../lib/sheetStock";
import { useColors } from "../../lib/theme";
import { useLayout } from "../../lib/layout";
import Header, { HEADER_H } from "../../components/Header";
import LiquidGlass from "../../components/LiquidGlass";
import ProductCard, { Product } from "../../components/ProductCard";
import { ProductGridSkeleton } from "../../components/Skeleton";
import ModelsContent from "../../components/ModelsContent";
import { SHOP_CATS, ShopCat, fetchCatalog, isShopCat, pinRank, shopCategory } from "../../lib/catalog";

const MATERIALS = ["All", "PLA+", "PETG", "TPU", "Nylon", "ABS", "rPLA"];
const RECOMMENDED_SEARCHES = ["HS PLA+", "PETG", "N1", "3D Pen", "Rainbow", "TPU"];
const CAT_TINTS: Record<ShopCat, string> = { filament: "#FF521B", printer: "#3B82F6", pen: "#A855F7", model: "#10B981" };
type SortBy = "featured" | "price_asc" | "price_desc";

export default function Shop() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { cols, contentW, px, gridGap } = useLayout();
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const params = useLocalSearchParams<{ cat?: string }>();
  const [cat, setCat] = useState<ShopCat>(isShopCat(params.cat) ? params.cat : "filament");
  const [mat, setMat] = useState("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const listRef = useRef<FlatList>(null);
  const [loading, setLoading] = useState(true);

  // Home's Filaments / Printers / 3D Pens shortcuts open the matching category.
  useEffect(() => { if (isShopCat(params.cat)) { setCat(params.cat); setMat("All"); } }, [params.cat]);

  useEffect(() => {
    let alive = true;
    fetchCatalog((cached) => {
      if (!alive) return;
      setProducts(cached.products.filter((x) => shopCategory(x) !== null));
      setStock(cached.stock);
      setLoading(false);
    }).then((fresh) => {
      if (!alive) return;
      // Only filaments, 3D printers and 3D pens belong in the Shop.
      setProducts(fresh.products.filter((x) => shopCategory(x) !== null));
      setStock(fresh.stock);
      setLoading(false);
    });
    // Website (Supabase) stock changes arrive live; the daily sheet still wins for products it lists.
    const ch = supabase.channel("stock")
      .on("postgres_changes", { event: "*", schema: "public", table: "stock" },
        (payload: any) => setStock((prev) => ({
          ...prev,
          [payload.new.product_id]: sheetQty(payload.new.product_id) ?? payload.new.quantity,
        })))
      .subscribe();
    // Re-read the stock sheet every 5 min while the Shop is open.
    const poll = setInterval(() => {
      fetchSheetStock(true).then(() => { if (alive) setStock((prev) => withSheetStock(prev)); });
    }, 5 * 60_000);
    return () => { alive = false; clearInterval(poll); supabase.removeChannel(ch); };
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hasStockData = Object.keys(stock).length > 0;
    const hideOutOfStockBookOrPen = (p: Product) => {
      if (!hasStockData) return true;
      const isBookOrPen = shopCategory(p as any) === "pen" || /book/i.test(p.name) || /book/i.test((p as any).category ?? "");
      if (isBookOrPen && (stock[p.id] ?? 0) <= 0) return false;
      return true;
    };
    const applySortAndStock = (arr: Product[]) => {
      const filtered = inStockOnly && hasStockData ? arr.filter((p) => (stock[p.id] ?? 0) > 0) : arr;
      if (sortBy === "price_asc") return [...filtered].sort((a, b) => a.price - b.price);
      if (sortBy === "price_desc") return [...filtered].sort((a, b) => b.price - a.price);
      return filtered;
    };
    if (q) {
      return applySortAndStock(
        products.filter((p) => hideOutOfStockBookOrPen(p) && (p.name + " " + (p.material ?? "")).toLowerCase().includes(q))
      );
    }
    // N1, N2 and Mini-N lead 3D Printers; everything else keeps A–Z order.
    const inCat = products
      .filter((p) => shopCategory(p as any) === cat && hideOutOfStockBookOrPen(p))
      .sort((a, b) => pinRank(a as any) - pinRank(b as any));
    const matFiltered = cat !== "filament" || mat === "All" ? inCat : inCat.filter((p) => p.material === mat);
    return applySortAndStock(matFiltered);
  }, [products, stock, cat, mat, query, sortBy, inStockOnly]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      {loading ? (
        <ProductGridSkeleton topPad={insets.top + HEADER_H + 14} />
      ) : (
        <FlatList
          ref={listRef}
          key={`shop-${cols}`}
          data={cat === "model" && query.length === 0 ? [] : list}
          numColumns={cols}
          keyExtractor={(p) => p.id}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews
          onScroll={(e) => setShowTop(e.nativeEvent.contentOffset.y > 420)}
          scrollEventThrottle={100}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={c.label}
              onRefresh={() => {
                setRefreshing(true);
                fetchCatalog(undefined, true).then((fresh) => {
                  setProducts(fresh.products.filter((x) => shopCategory(x) !== null));
                  setStock(fresh.stock);
                  setRefreshing(false);
                }).catch(() => setRefreshing(false));
              }}
            />
          }
          columnWrapperStyle={{ gap: gridGap, paddingHorizontal: px }}
          contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 14, paddingBottom: 96, rowGap: 20, maxWidth: contentW, width: "100%", alignSelf: "center" }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: px, gap: 15, marginBottom: 6 }}>
              <Text style={[styles.title, { color: c.label }]}>Shop</Text>
              <LiquidGlass style={styles.search}>
                <Ionicons name="search" size={18} color={c.label2} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search filaments, printers, pens…"
                  placeholderTextColor={c.label2}
                  style={[styles.input, { color: c.label }]}
                />
                {query.length > 0 && (
                  <Pressable hitSlop={8} onPress={() => setQuery("")}>
                    <Ionicons name="close-circle" size={18} color={c.label2} />
                  </Pressable>
                )}
              </LiquidGlass>
              {/* Live Search Activity / Recommended Searches */}
              {query.length > 0 ? (
                <View style={[styles.liveSearchBar, { backgroundColor: c.card, borderColor: c.sep }]}>
                  <View style={styles.liveSearchDot} />
                  <Text style={{ color: c.label, fontSize: 12, fontWeight: "700", flex: 1 }}>
                    LIVE SEARCH · {list.length} {list.length === 1 ? "match" : "matches"} for &ldquo;{query.trim()}&rdquo;
                  </Text>
                  <Pressable onPress={() => setQuery("")} hitSlop={8}>
                    <Text style={{ color: "#FF521B", fontSize: 12, fontWeight: "700" }}>Clear</Text>
                  </Pressable>
                </View>
              ) : (
                <FlatList
                  horizontal
                  data={RECOMMENDED_SEARCHES}
                  keyExtractor={(item) => item}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 6, paddingHorizontal: 2, alignItems: "center" }}
                  ListHeaderComponent={
                    <Text style={{ color: c.label2, fontSize: 11.5, fontWeight: "700", marginRight: 2 }}>Try:</Text>
                  }
                  renderItem={({ item }) => (
                    <Pressable
                      onPress={() => setQuery(item)}
                      style={({ pressed }) => [
                        styles.recChip,
                        { backgroundColor: c.fill },
                        pressed && { transform: [{ scale: 0.95 }], opacity: 0.85 },
                      ]}
                    >
                      <Ionicons name="trending-up" size={12} color="#FF521B" />
                      <Text style={{ color: c.label, fontSize: 11.5, fontWeight: "600" }}>{item}</Text>
                    </Pressable>
                  )}
                />
              )}
              {query.length === 0 && (
                <View style={styles.cats}>
                  {SHOP_CATS.map((sc) => {
                    const on = cat === sc.key;
                    const tint = CAT_TINTS[sc.key];
                    return (
                      <Pressable
                        key={sc.key}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: on }}
                        onPress={() => { setCat(sc.key); setMat("All"); }}
                        style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.96 }] }]}
                      >
                        <LiquidGlass
                          variant="clear"
                          style={[
                            styles.catGlass,
                            on && { borderColor: tint, borderWidth: 1.5, backgroundColor: `${tint}16` },
                          ]}
                        >
                          <View style={[styles.catSquircle, { backgroundColor: on ? tint : `${tint}22` }]}>
                            <Ionicons name={sc.icon as any} size={21} color={on ? "#FFFFFF" : tint} />
                          </View>
                          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ color: c.label, fontWeight: on ? "800" : "600", fontSize: 11.5 }}>
                            {sc.label}
                          </Text>
                        </LiquidGlass>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              {query.length === 0 && cat === "filament" && (
                <FlatList
                  horizontal
                  data={MATERIALS}
                  keyExtractor={(m) => m}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 6, paddingHorizontal: 2 }}
                  renderItem={({ item }) => {
                    const on = mat === item;
                    return on ? (
                      <Pressable onPress={() => setMat(item)} style={[styles.chip, { backgroundColor: c.chipOn }]}>
                        <Text style={{ color: c.chipOnFg, fontWeight: "700", fontSize: 13 }}>{item}</Text>
                      </Pressable>
                    ) : (
                      <Pressable onPress={() => setMat(item)}>
                        <LiquidGlass variant="clear" style={styles.chip}>
                          <Text style={{ color: c.label, fontWeight: "600", fontSize: 13 }}>{item}</Text>
                        </LiquidGlass>
                      </Pressable>
                    );
                  }}
                />
              )}
              {(cat !== "model" || query.length > 0) && (
              <View style={styles.filterRow}>
                <Text style={{ color: c.label2, fontSize: 13 }}>
                  {list.length} {list.length === 1 ? "product" : "products"}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Pressable accessibilityRole="button" onPress={() => setInStockOnly((v) => !v)}>
                    {inStockOnly ? (
                      <View style={[styles.miniChip, { backgroundColor: "#10B981" }]}>
                        <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>In Stock</Text>
                      </View>
                    ) : (
                      <LiquidGlass variant="clear" style={styles.miniChip}>
                        <Text style={{ color: c.label, fontSize: 12, fontWeight: "600" }}>In Stock</Text>
                      </LiquidGlass>
                    )}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setSortBy((s) => (s === "featured" ? "price_asc" : s === "price_asc" ? "price_desc" : "featured"))}
                  >
                    {sortBy !== "featured" ? (
                      <View style={[styles.miniChip, { backgroundColor: c.accent, flexDirection: "row", gap: 4 }]}>
                        <Ionicons name="swap-vertical" size={13} color="#111" />
                        <Text style={{ color: "#111", fontSize: 12, fontWeight: "700" }}>
                          {sortBy === "price_asc" ? "Price ↑" : "Price ↓"}
                        </Text>
                      </View>
                    ) : (
                      <LiquidGlass variant="clear" style={[styles.miniChip, { flexDirection: "row", gap: 4 }]}>
                        <Ionicons name="swap-vertical" size={13} color={c.label} />
                        <Text style={{ color: c.label, fontSize: 12, fontWeight: "600" }}>Sort</Text>
                      </LiquidGlass>
                    )}
                  </Pressable>
                </View>
              </View>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <View style={{ flex: 1 }}>
              <ProductCard p={item} stock={stock[item.id]} />
            </View>
          )}
          ListEmptyComponent={
            cat === "model" && query.length === 0 ? (
              <ModelsContent embedded />
            ) : (
            <View style={{ alignItems: "center", paddingTop: 60, gap: 10 }}>
              <Ionicons name="search" size={38} color={c.label2} />
              <Text style={{ color: c.label, fontWeight: "700", fontSize: 17 }}>No matches found</Text>
              <Text style={{ color: c.label2, fontSize: 13 }}>Try another keyword or clear active filters.</Text>
              {(query.length > 0 || mat !== "All" || inStockOnly || sortBy !== "featured") && (
                <Pressable
                  onPress={() => { setQuery(""); setMat("All"); setInStockOnly(false); setSortBy("featured"); }}
                  style={[styles.resetBtn, { backgroundColor: c.accent }]}
                >
                  <Text style={{ color: "#111", fontWeight: "800", fontSize: 13 }}>Reset filters</Text>
                </Pressable>
              )}
            </View>
            )
          }
        />
      )}
      {showTop && (
        <LiquidGlass style={styles.topBtnWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scroll to top"
            onPress={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
            style={styles.topBtn}
          >
            <Ionicons name="arrow-up" size={18} color={c.label} />
          </Pressable>
        </LiquidGlass>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 25, fontWeight: "700", letterSpacing: -0.4 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 46, borderRadius: 18, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 14.5, padding: 0 },
  chip: { height: 36, paddingHorizontal: 16, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  recChip: { flexDirection: "row", alignItems: "center", gap: 5, height: 30, paddingHorizontal: 12, borderRadius: 999 },
  liveSearchBar: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 9 },
  liveSearchDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: "#10B981" },
  cats: { flexDirection: "row", gap: 8, paddingVertical: 4 },
  catGlass: { flexDirection: "column", gap: 7, paddingVertical: 12, paddingHorizontal: 6, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  catSquircle: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  filterRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingVertical: 4 },
  miniChip: { height: 34, paddingHorizontal: 14, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  resetBtn: { marginTop: 4, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  topBtnWrap: { position: "absolute", right: 18, bottom: 92, width: 44, height: 44, borderRadius: 22, shadowColor: "#000", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 6 },
  topBtn: { flex: 1, alignItems: "center", justifyContent: "center" },
});
