import { useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import { useStore, toggleSaveP } from "../../lib/store";
import { requireAccount } from "../../lib/auth";
import Header, { HEADER_H } from "../../components/Header";

type Item = { id: string; name: string; category: string; image_url: string };
const CATS = ["All", "Filaments", "Printers", "3D Pens"];
const CAT_MAP: Record<string, string> = { Filaments: "filament", Printers: "printer", "3D Pens": "pen" };

export default function Models() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [cat, setCat] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("products")
        .select("id,name,category,image_url")
        .order("name")
        .limit(60);
      setItems((data as any) ?? []);
      setLoading(false);
    })();
  }, []);

  const list = useMemo(
    () => (cat === "All" ? items : items.filter((m) => m.category === CAT_MAP[cat])),
    [items, cat]
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color={c.label} />
      ) : (
        <FlatList
          data={list}
          numColumns={2}
          keyExtractor={(m) => m.id}
          columnWrapperStyle={{ gap: 12, paddingHorizontal: 18 }}
          contentContainerStyle={{ paddingTop: insets.top + HEADER_H, paddingBottom: 110, rowGap: 18 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: 18, gap: 14, marginBottom: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
                <View>
                  <Text style={[styles.title, { color: c.label }]}>Showcase</Text>
                  <Text style={{ color: c.label2, fontSize: 13 }}>Printed with NFIL3D</Text>
                </View>
                <Pressable style={[styles.upload, { backgroundColor: c.label }]}>
                  <Ionicons name="add" size={16} color={c.bg} />
                  <Text style={{ color: c.bg, fontWeight: "700", fontSize: 14 }}>Share</Text>
                </Pressable>
              </View>
              <FlatList
                horizontal data={CATS} keyExtractor={(m) => m} showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
                renderItem={({ item }) => {
                  const on = cat === item;
                  return (
                    <Pressable onPress={() => setCat(item)} style={[styles.chip, { backgroundColor: on ? c.chipOn : c.fill }]}>
                      <Text style={{ color: on ? c.chipOnFg : c.label, fontWeight: "600", fontSize: 13 }}>{item}</Text>
                    </Pressable>
                  );
                }}
              />
            </View>
          }
          renderItem={({ item }) => <ModelCard m={item} c={c} onOpen={() => router.push(`/product/${item.id}`)} />}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 50, gap: 10 }}>
              <Ionicons name="cube-outline" size={34} color={c.label2} />
              <Text style={{ color: c.label2 }}>Nothing here yet.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

function ModelCard({ m, c, onOpen }: { m: Item; c: any; onOpen: () => void }) {
  const router = useRouter();
  const saved = useStore((s) => s.savedP.includes(m.id));
  return (
    <Pressable style={{ flex: 1, gap: 8 }} onPress={onOpen}>
      <View style={[styles.ph, { backgroundColor: c.ph }]}>
        <Image source={{ uri: m.image_url }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={120} />
        <Pressable hitSlop={8} style={styles.heart} onPress={(e) => { e.stopPropagation(); if (requireAccount(router)) toggleSaveP(m.id); }}>
          <Ionicons name={saved ? "heart" : "heart-outline"} size={16} color={saved ? c.heart : "#fff"} />
        </Pressable>
      </View>
      <Text numberOfLines={1} style={{ color: c.label, fontWeight: "600", fontSize: 13.5 }}>{m.name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  upload: { flexDirection: "row", alignItems: "center", gap: 4, height: 36, paddingHorizontal: 14, borderRadius: 999 },
  chip: { height: 32, paddingHorizontal: 14, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  ph: { aspectRatio: 1, borderRadius: 18, overflow: "hidden", position: "relative" },
  heart: { position: "absolute", top: 8, right: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(0,0,0,0.32)", alignItems: "center", justifyContent: "center" },
});
