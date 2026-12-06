import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator, Linking } from "react-native";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase, inr } from "../../lib/supabase";
import { addToCart, useStore, cartCount, toggleSaveP } from "../../lib/store";
import { STORE_URL } from "../../lib/catalog";
import { requireAccount } from "../../lib/auth";
import { useColors } from "../../lib/theme";

type Product = { id: string; name: string; material: string | null; price: number; regular_price: number | null; image_url: string; category: string | null; source_url: string | null };

// Filament colour swatches: the colour comes after "|" in the product name.
const COLOR_HEX: Record<string, string> = {
  "raven black": "#141414", "snow white": "#F4F4F4", "natural white": "#EDE6D6",
  "emerald green": "#1FA463", red: "#D42A2A", yellow: "#F6C32E", blue: "#1E73E8",
  green: "#2E9E4F", orange: "#F26B1F", grey: "#8A8A8E", gray: "#8A8A8E", black: "#141414",
  white: "#F4F4F4", silver: "#C4C4C8", gold: "#C9A227", purple: "#7A3FF2", pink: "#F25C9A",
  skin: "#E8B48C", brown: "#6B4A2B",
};
const COLOR_KEYS = Object.keys(COLOR_HEX).sort((a, b) => b.length - a.length);
function colorOf(name: string) {
  // "ABS FR | Raven Black 1.75mm" → "Raven Black"; drop the diameter suffix.
  const label = (name.split("|")[1] || "").replace(/\s*\d+(\.\d+)?\s*mm\b.*$/i, "").trim();
  const text = (label || name).toLowerCase();
  if (text.includes("rainbow")) return { label, bg: "rainbow" as const };
  const key = COLOR_KEYS.find((k) => text.includes(k));
  return { label, bg: key ? COLOR_HEX[key] : "#9A9AA0" };
}

function storeProductUrl(source: string | null) {
  try {
    const url = new URL(source ?? "");
    if (url.protocol === "https:" && ["nfil3d.com", "www.nfil3d.com"].includes(url.hostname) && !url.username && !url.password) return url.href;
  } catch {}
  return STORE_URL;
}

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const count = useStore(cartCount);
  const saved = useStore((s) => s.savedP.includes(String(id)));
  const [p, setP] = useState<Product | null>(null);
  const [family, setFamily] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [linkError, setLinkError] = useState(false);
  const inCart = useStore((s) => s.cart.find((line) => line.id === id)?.qty ?? 0);
  const [qty, setQty] = useState(0);
  const [added, setAdded] = useState(false);
  const [n, setN] = useState(1);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setP(null);
    setQty(0);
    setN(1);
    setAdded(false);
    setLinkError(false);
    void (async () => {
      try {
        const [product, stock] = await Promise.all([
          supabase.from("products").select("id,name,material,price,regular_price,image_url,category,source_url")
            .eq("id", id).abortSignal(controller.signal).maybeSingle(),
          supabase.from("stock").select("quantity").eq("product_id", id).abortSignal(controller.signal).maybeSingle(),
        ]);
        if (!active) return;
        setP(product.data);
        setQty(stock.data?.quantity ?? 0);
        const item = product.data as Product | null;
        if (item?.category === "filament" && item.material) {
          const { data: fam } = await supabase.from("products")
            .select("id,name,material,price,regular_price,image_url,category,source_url")
            .eq("category", "filament").eq("material", item.material).order("name")
            .abortSignal(controller.signal);
          if (active) setFamily((fam as Product[]) ?? []);
        } else setFamily([]);
      } finally { if (active) setLoading(false); }
    })().catch(() => {});
    const ch = supabase.channel("stock-" + id)
      .on("postgres_changes", { event: "*", schema: "public", table: "stock", filter: `product_id=eq.${id}` },
        (pl) => { if (active) setQty(pl.eventType === "DELETE" ? 0 : (pl.new.quantity ?? 0)); })
      .subscribe();
    return () => { active = false; controller.abort(); void supabase.removeChannel(ch); };
  }, [id]);

  const swatches = useMemo(() => family.map((f) => ({ id: f.id, ...colorOf(f.name), on: f.id === id })), [family, id]);

  if (loading) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator style={{ flex: 1 }} color={c.label} /></View>;
  if (!p) return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center", alignItems: "center", gap: 12 }}>
    <Text style={{ color: c.label }}>This product couldn't load.</Text>
    <Pressable accessibilityRole="button" onPress={() => router.replace("/shop")}><Text style={{ color: c.label, fontWeight: "700" }}>Back to shop</Text></Pressable>
  </View>;
  const out = qty <= 0;
  const remaining = Math.max(0, qty - inCart);
  const selected = Math.min(n, Math.max(1, remaining));
  const onSale = !!p.regular_price && p.regular_price > p.price;
  const off = onSale ? Math.round((1 - p.price / (p.regular_price as number)) * 100) : 0;
  const colorName = colorOf(p.name).label;
  const addNow = () => {
    if (!requireAccount(router)) return false;
    addToCart({ id: p.id, name: p.name, image_url: p.image_url, price: p.price }, selected);
    return true;
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        {/* image header */}
        <View style={[styles.hero, { backgroundColor: c.ph }]}>
          <Image source={{ uri: p.image_url }} style={styles.heroImg} contentFit="contain" transition={150} />
          <GlassBtn c={c} style={{ top: insets.top + 6, left: 16 }} icon="chevron-back" onPress={() => router.back()} />
          <GlassBtn c={c} style={{ top: insets.top + 6, right: 64 }} icon={saved ? "heart" : "heart-outline"} color={saved ? c.heart : undefined} onPress={() => { if (requireAccount(router)) toggleSaveP(p.id); }} />
          <View style={{ position: "absolute", top: insets.top + 6, right: 16, width: 42, height: 42 }}>
            <GlassBtn c={c} style={{ top: 0, left: 0 }} icon="cart-outline" onPress={() => router.push("/cart")} />
            {count > 0 && <View style={[styles.cartBadge, { backgroundColor: c.accent }]}><Text style={styles.cartBadgeT}>{count}</Text></View>}
          </View>
        </View>

        <View style={{ padding: 20, gap: 14 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={[styles.cap, { color: c.label }]}>{(p.material || p.category || "").toUpperCase()}</Text>
            {onSale && <View style={[styles.off, { backgroundColor: c.accent }]}><Text style={styles.offT}>{off}% OFF</Text></View>}
          </View>
          <Text style={[styles.name, { color: c.label }]}>{p.name}</Text>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <Text style={[styles.price, { color: c.label }]}>{inr(p.price)}</Text>
            {onSale && <Text style={[styles.strike, { color: c.label2 }]}>{inr(p.regular_price as number)}</Text>}
            <Text style={[styles.excl, { color: c.label2 }]}>incl. GST</Text>
          </View>
          <Text style={{ color: out ? c.bad : c.good, fontWeight: "600", fontSize: 13 }}>● {out ? "Out of stock" : `${qty} in stock`}</Text>

          {swatches.length > 1 && (
            <View style={{ gap: 10, marginTop: 2 }}>
              <Text style={[styles.cap, { color: c.label2 }]}>COLOUR · <Text style={{ color: c.label }}>{colorName}</Text></Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 2 }}>
                {swatches.map((sw) => (
                  <Pressable key={sw.id} accessibilityRole="button" accessibilityLabel={sw.label || "Colour option"}
                    accessibilityState={{ selected: sw.on }} onPress={() => router.replace(`/product/${sw.id}`)}
                    style={[styles.sw, sw.on && { borderWidth: 2, borderColor: c.label }]}>
                    {sw.bg === "rainbow" ? (
                      <View style={styles.rainbow}>
                        {["#ff3b30", "#ffcc00", "#34c759", "#0a84ff", "#5e5ce6"].map((col) => (
                          <View key={col} style={{ flex: 1, backgroundColor: col }} />
                        ))}
                      </View>
                    ) : (
                      <View style={[styles.swFill, { backgroundColor: sw.bg }]} />
                    )}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <Text style={{ color: c.label2, lineHeight: 21 }}>
            Check NFIL3D.com for the full product specifications, options and current pricing.
          </Text>
          {linkError && <Text accessibilityRole="alert" style={{ color: c.bad }}>Could not open your browser. Visit nfil3d.com directly.</Text>}
        </View>
      </ScrollView>

      {/* glass buy bar */}
      <BlurView intensity={40} tint={c.glassTint} style={[styles.bar, { backgroundColor: c.glass, borderColor: c.sep, paddingBottom: insets.bottom + 10 }]}>
        <View style={[styles.qtyPill, { backgroundColor: c.fill }]}>
          <Pressable hitSlop={8} onPress={() => setN(Math.max(1, selected - 1))} style={[styles.qBtn, { backgroundColor: c.card }]}><Ionicons name="remove" size={17} color={c.label} /></Pressable>
          <Text style={{ color: c.label, fontWeight: "800", minWidth: 22, textAlign: "center" }}>{selected}</Text>
          <Pressable hitSlop={8} onPress={() => setN(Math.max(1, Math.min(remaining, selected + 1)))} style={[styles.qBtn, { backgroundColor: c.card }]}><Ionicons name="add" size={17} color={c.label} /></Pressable>
        </View>
        <Pressable disabled={!remaining} style={[styles.addBtn, { backgroundColor: c.accent, opacity: remaining ? 1 : 0.4 }]}
          onPress={() => { if (addNow()) setAdded(true); }}>
          <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 15 }}>{added ? "Added ✓" : "Add to cart"}</Text>
        </Pressable>
        <Pressable accessibilityRole="link" style={[styles.buyBtn, { backgroundColor: c.label }]}
          onPress={() => { setLinkError(false); void Linking.openURL(storeProductUrl(p.source_url)).catch(() => setLinkError(true)); }}>
          <Text style={{ color: c.bg, fontWeight: "800", fontSize: 14 }}>View on site</Text>
        </Pressable>
      </BlurView>
    </View>
  );
}

function GlassBtn({ c, icon, color, onPress, style }: any) {
  return (
    <Pressable onPress={onPress} style={[styles.glassBtn, { borderColor: c.sep }, style]}>
      <BlurView intensity={30} tint={c.glassTint} style={styles.glassInner}>
        <Ionicons name={icon} size={20} color={color || c.label} />
      </BlurView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { height: 410, position: "relative", alignItems: "center", justifyContent: "center" },
  heroImg: { width: "80%", height: "78%" },
  glassBtn: { position: "absolute", width: 42, height: 42, borderRadius: 21, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  glassInner: { flex: 1, alignItems: "center", justifyContent: "center" },
  cartBadge: { position: "absolute", top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  cartBadgeT: { color: "#111", fontSize: 10, fontWeight: "800" },
  cap: { fontSize: 12, fontWeight: "700", letterSpacing: 0.6 },
  off: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  offT: { fontSize: 11, fontWeight: "800", color: "#111" },
  name: { fontSize: 24, fontWeight: "700", lineHeight: 30, letterSpacing: -0.2 },
  price: { fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  strike: { fontSize: 15, textDecorationLine: "line-through" },
  excl: { fontSize: 12 },
  sw: { width: 40, height: 40, borderRadius: 20, padding: 2 },
  swFill: { flex: 1, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(0,0,0,0.15)" },
  rainbow: { flex: 1, borderRadius: 18, overflow: "hidden", flexDirection: "row" },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  qtyPill: { flexDirection: "row", alignItems: "center", gap: 2, borderRadius: 999, padding: 3 },
  qBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  addBtn: { flex: 1, height: 48, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  buyBtn: { height: 48, paddingHorizontal: 18, borderRadius: 999, alignItems: "center", justifyContent: "center" },
});
