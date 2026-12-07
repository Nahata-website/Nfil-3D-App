import { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase, inr, exGst } from "../../lib/supabase";
import { addToCart, useStore, cartCount, toggleSaveP } from "../../lib/store";
import { useColors } from "../../lib/theme";
import ProductCard from "../../components/ProductCard";

type Product = { id: string; name: string; material: string; price: number; regular_price: number | null; image_url: string; category: string };

const COLOR_HEX: Record<string, string> = {
  "raven black": "#141414", "snow white": "#F4F4F4", "natural white": "#EDE6D6",
  "emerald green": "#1FA463", red: "#D42A2A", yellow: "#F6C32E", blue: "#1E73E8",
  green: "#2E9E4F", orange: "#F26B1F", grey: "#8A8A8E", gray: "#8A8A8E", black: "#141414",
  white: "#F4F4F4", silver: "#C4C4C8", gold: "#C9A227", purple: "#7A3FF2", pink: "#F25C9A",
  skin: "#E8B48C", brown: "#6B4A2B",
};
function colorOf(name: string) {
  const c = (name.split("|")[1] || "").trim();
  const k = c.toLowerCase();
  if (k.includes("rainbow")) return { label: c, bg: "rainbow" as const };
  return { label: c, bg: COLOR_HEX[k] || "#9A9AA0" };
}

const REVIEWS = [
  { name: "Aarav P.", date: "2 weeks ago", stars: 5, text: "Prints clean, no stringing. Consistent diameter — dialed in first try." },
  { name: "Meera S.", date: "1 month ago", stars: 4, text: "Great colour and finish. Spool packed well. Will reorder." },
  { name: "Dev R.", date: "1 month ago", stars: 5, text: "Strong layer adhesion. Used it for functional parts, holding up great." },
];

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const count = useStore(cartCount);
  const saved = useStore((s) => s.savedP.includes(String(id)));
  const [p, setP] = useState<Product | null>(null);
  const [family, setFamily] = useState<Product[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [relatedStock, setRelatedStock] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(0);
  const [added, setAdded] = useState(false);
  const [n, setN] = useState(1);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("products").select("*").eq("id", id).single();
      setP(data);
      const { data: st } = await supabase.from("stock").select("quantity").eq("product_id", id).single();
      setQty(st?.quantity ?? 0);
      if (data?.category === "filament" && data?.material) {
        const { data: fam } = await supabase
          .from("products").select("id,name,material,price,regular_price,image_url,category")
          .eq("category", "filament").eq("material", data.material).order("name");
        setFamily((fam as any) ?? []);
      }
      const { data: more } = await supabase
        .from("products")
        .select("id,name,material,price,regular_price,image_url,category")
        .in("category", ["filament", "printer", "pen"])
        .gt("price", 0)
        .neq("id", id)
        .order("name")
        .limit(12);
      const list = ((more as any[]) ?? []).sort((a, b) =>
        (a.category === data?.category ? 0 : 1) - (b.category === data?.category ? 0 : 1)
      ).slice(0, 6);
      setRelated(list);
      if (list.length > 0) {
        const { data: stAll } = await supabase.from("stock").select("product_id,quantity").in("product_id", list.map((x) => x.id));
        setRelatedStock(Object.fromEntries((stAll ?? []).map((r: any) => [r.product_id, r.quantity])));
      }
    })();
    const ch = supabase.channel("stock-" + id)
      .on("postgres_changes", { event: "*", schema: "public", table: "stock", filter: `product_id=eq.${id}` },
        (pl: any) => setQty(pl.new.quantity))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id]);

  const swatches = useMemo(() => family.map((f) => ({ id: f.id, ...colorOf(f.name), on: f.id === id })), [family, id]);
  const colorName = p ? colorOf(p.name).label : "";

  if (!p) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator style={{ flex: 1 }} color={c.label} /></View>;
  const out = qty <= 0;
  const onSale = !!p.regular_price && p.regular_price > p.price;
  const off = onSale ? Math.round((1 - p.price / (p.regular_price as number)) * 100) : 0;
  const addNow = () => addToCart({ id: p.id, name: p.name, image_url: p.image_url, price: p.price }, n);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        {/* image header */}
        <View style={[styles.hero, { backgroundColor: c.ph }]}>
          <Image source={{ uri: p.image_url }} style={styles.heroImg} contentFit="contain" transition={150} />
          <GlassBtn c={c} style={{ top: insets.top + 6, left: 16 }} icon="chevron-back" onPress={() => router.back()} />
          <GlassBtn c={c} style={{ top: insets.top + 6, right: 64 }} icon={saved ? "heart" : "heart-outline"} color={saved ? c.heart : undefined} onPress={() => toggleSaveP(p.id)} />
          <View style={{ position: "absolute", top: insets.top + 6, right: 16 }}>
            <GlassBtn c={c} style={{ position: "relative" }} icon="cart-outline" onPress={() => router.push("/cart")} />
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
            <Text style={[styles.price, { color: c.label }]}>{inr(exGst(p.price))}</Text>
            {onSale && <Text style={[styles.strike, { color: c.label2 }]}>{inr(exGst(p.regular_price as number))}</Text>}
            <Text style={[styles.excl, { color: c.label2 }]}>excl. GST · +18% at checkout</Text>
          </View>
          <Text style={{ color: out ? c.bad : c.good, fontWeight: "600", fontSize: 13 }}>● {out ? "Out of stock" : `${qty} in stock`}</Text>

          {/* colour swatches */}
          {swatches.length > 1 && (
            <View style={{ gap: 10, marginTop: 2 }}>
              <Text style={[styles.cap, { color: c.label2 }]}>COLOUR · <Text style={{ color: c.label }}>{colorName}</Text></Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 2 }}>
                {swatches.map((sw) => (
                  <Pressable key={sw.id} onPress={() => router.push(`/product/${sw.id}`)}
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

          {/* specs */}
          <View style={{ gap: 8, marginTop: 8 }}>
            <Text style={[styles.cap, { color: c.label2 }]}>SPECIFICATIONS</Text>
            <View style={[styles.specs, { backgroundColor: c.ph === "#F2F2F7" ? "#F7F7FA" : c.card, borderColor: c.sep }]}>
              {[
                ["Material", p.material || "—"],
                ["Diameter", "1.75 mm"],
                ["Net weight", "1 kg"],
                ["Tolerance", "±0.015 mm"],
              ].map(([k, v], i) => (
                <View key={k} style={[styles.specRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
                  <Text style={{ color: c.label2, fontSize: 14 }}>{k}</Text>
                  <Text style={{ color: c.label, fontSize: 14, fontWeight: "600" }}>{v}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* reviews */}
          <View style={{ gap: 10, marginTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={[styles.secTitle, { color: c.label }]}>Reviews</Text>
              <Text style={{ color: c.label2, fontSize: 13 }}>4.8 ★ · 126 reviews</Text>
            </View>
            {REVIEWS.map((r) => (
              <View key={r.name} style={[styles.review, { backgroundColor: c.ph === "#F2F2F7" ? "#F7F7FA" : c.card }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: c.label, fontWeight: "700", fontSize: 14 }}>{r.name}</Text>
                  <Text style={{ color: c.label2, fontSize: 12 }}>{r.date}</Text>
                </View>
                <Text style={{ color: "#F5A623", fontSize: 13, letterSpacing: 1, marginTop: 2 }}>{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}</Text>
                <Text style={{ color: c.label, fontSize: 14, lineHeight: 20, marginTop: 4 }}>{r.text}</Text>
              </View>
            ))}
          </View>
          {/* more products */}
          {related.length > 0 && (
            <View style={{ gap: 12, marginTop: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={[styles.secTitle, { color: c.label }]}>More products</Text>
                <Pressable onPress={() => router.push("/shop")}>
                  <Text style={{ color: c.label2, fontWeight: "600", fontSize: 13 }}>See all</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18 }}>
                {related.map((item) => (
                  <View key={item.id} style={{ width: "48%" }}>
                    <ProductCard p={item} stock={relatedStock[item.id]} />
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* glass buy bar */}
      <BlurView intensity={40} tint={c.glassTint} style={[styles.bar, { backgroundColor: c.glass, borderColor: c.sep, paddingBottom: insets.bottom + 10 }]}>
        <View style={[styles.qtyPill, { backgroundColor: c.fill }]}>
          <Pressable hitSlop={8} onPress={() => setN(Math.max(1, n - 1))} style={[styles.qBtn, { backgroundColor: c.card }]}><Ionicons name="remove" size={17} color={c.label} /></Pressable>
          <Text style={{ color: c.label, fontWeight: "800", minWidth: 22, textAlign: "center" }}>{n}</Text>
          <Pressable hitSlop={8} onPress={() => setN(Math.min(qty || 99, n + 1))} style={[styles.qBtn, { backgroundColor: c.card }]}><Ionicons name="add" size={17} color={c.label} /></Pressable>
        </View>
        <Pressable disabled={out} style={[styles.addBtn, { backgroundColor: c.accent, opacity: out ? 0.4 : 1 }]}
          onPress={() => { addNow(); setAdded(true); }}>
          <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 15 }}>{added ? "Added ✓" : "Add to cart"}</Text>
        </Pressable>
        <Pressable disabled={out} style={[styles.buyBtn, { backgroundColor: c.label, opacity: out ? 0.4 : 1 }]}
          onPress={() => { addNow(); router.push("/cart"); }}>
          <Text style={{ color: c.bg, fontWeight: "800", fontSize: 15 }}>Buy now</Text>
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
  swFill: { flex: 1, borderRadius: 18 },
  rainbow: { flex: 1, borderRadius: 18, overflow: "hidden", flexDirection: "row" },
  specs: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  specRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 12 },
  secTitle: { fontSize: 20, fontWeight: "700" },
  review: { borderRadius: 14, padding: 14, gap: 2 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  qtyPill: { flexDirection: "row", alignItems: "center", gap: 2, borderRadius: 999, padding: 3 },
  qBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  addBtn: { flex: 1, height: 48, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  buyBtn: { height: 48, paddingHorizontal: 18, borderRadius: 999, alignItems: "center", justifyContent: "center" },
});
