// Models: community 3D models to print, browsed by category.
// Shop products don't appear here. The model collections published on
// nfil3d.com are listed first; categories show an empty state until the
// community feed exists.
import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, Alert, Linking, Platform, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../lib/theme";
import { supabase } from "../../lib/supabase";
import Header, { HEADER_H } from "../../components/Header";
import { itemKind } from "../../lib/catalog";

type Collection = { id: string; name: string; image_url: string; source_url: string | null };
// "🪖 Best 3D printable models for…" → "Best 3D printable models for…"
const cleanName = (n: string) => n.replace(/^[^\p{L}\p{N}]+/u, "").trim();

type Cat = { key: string; label: string; icon: any; tint: string };
const CATEGORIES: Cat[] = [
  { key: "christmas", label: "Christmas", icon: "snow-outline", tint: "#E5484D" },
  { key: "household", label: "Household", icon: "home-outline", tint: "#0090FF" },
  { key: "toys", label: "Toys & Games", icon: "game-controller-outline", tint: "#8E4EC6" },
  { key: "tools", label: "Tools", icon: "construct-outline", tint: "#F76B15" },
  { key: "diy", label: "Hobbies & DIY", icon: "hammer-outline", tint: "#12A594" },
  { key: "printer-parts", label: "3D Printer Parts", icon: "print-outline", tint: "#1C2024" },
  { key: "art", label: "Art", icon: "color-palette-outline", tint: "#D6409F" },
  { key: "miniatures", label: "Miniatures", icon: "dice-outline", tint: "#AB6400" },
  { key: "cosplay", label: "Props & Cosplay", icon: "shield-outline", tint: "#3E63DD" },
  { key: "fashion", label: "Fashion", icon: "shirt-outline", tint: "#E54666" },
];
const FEEDS = ["For You", "Trending"] as const;

export default function Models() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [feed, setFeed] = useState<(typeof FEEDS)[number]>("For You");
  const [cat, setCat] = useState<string | null>(null);
  const containerW = Platform.OS === "web" ? Math.min(width, 430) : width;
  const tileW = Math.max(120, (containerW - 18 * 2 - 12) / 2);
  const current = CATEGORIES.find((x) => x.key === cat) ?? null;
  const [collections, setCollections] = useState<Collection[]>([]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("products").select("id,name,image_url,source_url,category").order("name");
      setCollections(((data as any[]) ?? []).filter((p) => itemKind(p) === "model"));
    })();
  }, []);

  async function share() {
    const { data } = await supabase.auth.getUser();
    if (!data.user || data.user.is_anonymous) return router.push("/login");
    Alert.alert("Share a model", "Publishing 3D models from the app is coming soon.");
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      <ScrollView showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 14, paddingBottom: 96, gap: 18 }}>
        <View style={[styles.row, { paddingHorizontal: 18 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: c.label }]}>Models</Text>
            <Text style={{ color: c.label2, fontSize: 13 }}>3D models to print with NFIL3D</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={share} style={[styles.share, { backgroundColor: c.label }]}>
            <Ionicons name="add" size={16} color={c.bg} />
            <Text style={{ color: c.bg, fontWeight: "700", fontSize: 14 }}>Share</Text>
          </Pressable>
        </View>

        {/* For You / Trending */}
        <View style={[styles.seg, { backgroundColor: c.fill, marginHorizontal: 18 }]}>
          {FEEDS.map((f) => {
            const on = feed === f;
            return (
              <Pressable key={f} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setFeed(f)}
                style={[styles.segBtn, on && { backgroundColor: c.card }]}>
                <Text style={{ color: on ? c.label : c.label2, fontWeight: "700", fontSize: 13 }}>{f}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Category chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
          {[{ key: null, label: "All", icon: "apps-outline" } as any, ...CATEGORIES].map((x) => {
            const on = cat === x.key;
            return (
              <Pressable key={x.label} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setCat(x.key)}
                style={[styles.chip, { backgroundColor: on ? c.chipOn : c.fill }]}>
                <Ionicons name={x.icon} size={14} color={on ? c.chipOnFg : c.label} />
                <Text style={{ color: on ? c.chipOnFg : c.label, fontWeight: "600", fontSize: 13 }}>{x.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {current ? (
          <View style={[styles.empty, { backgroundColor: c.fill, marginHorizontal: 18 }]}>
            <View style={[styles.emptyIcon, { backgroundColor: current.tint + "1A" }]}>
              <Ionicons name={current.icon} size={30} color={current.tint} />
            </View>
            <Text style={{ color: c.label, fontWeight: "700", fontSize: 17 }}>No {current.label} models yet</Text>
            <Text style={{ color: c.label2, textAlign: "center", lineHeight: 20 }}>
              Models shared by the NFIL3D community will appear here.
            </Text>
            <Pressable accessibilityRole="button" onPress={share} style={[styles.cta, { backgroundColor: c.accent }]}>
              <Text style={{ color: "#111", fontWeight: "800" }}>Share the first one</Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ paddingHorizontal: 18, gap: 10 }}>
            {collections.length > 0 && (
              <>
                <View style={[styles.row, { alignItems: "baseline" }]}>
                  <Text style={{ color: c.label, fontWeight: "700", fontSize: 17, flex: 1 }}>Model collections</Text>
                  <Text style={{ color: c.label2, fontSize: 13 }}>{collections.length} on nfil3d.com</Text>
                </View>
                <View style={[styles.grid, { marginBottom: 12 }]}>
                  {collections.map((m) => (
                    <Pressable key={m.id} accessibilityRole="link" accessibilityLabel={cleanName(m.name)}
                      onPress={() => m.source_url && Linking.openURL(m.source_url)} style={{ width: tileW, gap: 6 }}>
                      <View style={[styles.cover, { backgroundColor: c.fill }]}>
                        <Image source={{ uri: m.image_url }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={120} />
                      </View>
                      <Text numberOfLines={2} style={{ color: c.label, fontWeight: "600", fontSize: 13, lineHeight: 17 }}>{cleanName(m.name)}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
            <Text style={{ color: c.label, fontWeight: "700", fontSize: 17 }}>Browse categories</Text>
            <View style={styles.grid}>
              {CATEGORIES.map((x) => (
                <Pressable key={x.key} accessibilityRole="button" accessibilityLabel={x.label} onPress={() => setCat(x.key)}
                  style={[styles.tile, { width: tileW, backgroundColor: c.fill }]}>
                  <View style={[styles.tileIcon, { backgroundColor: x.tint + "1A" }]}>
                    <Ionicons name={x.icon} size={22} color={x.tint} />
                  </View>
                  <Text numberOfLines={2} style={{ color: c.label, fontWeight: "700", fontSize: 14 }}>{x.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  share: { flexDirection: "row", alignItems: "center", gap: 4, height: 36, paddingHorizontal: 14, borderRadius: 999 },
  seg: { flexDirection: "row", borderRadius: 12, padding: 3 },
  segBtn: { flex: 1, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 999 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cover: { aspectRatio: 1, borderRadius: 16, overflow: "hidden" },
  tile: { gap: 10, padding: 14, borderRadius: 16 },
  tileIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", gap: 10, padding: 24, borderRadius: 20 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  cta: { marginTop: 6, height: 44, paddingHorizontal: 20, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
