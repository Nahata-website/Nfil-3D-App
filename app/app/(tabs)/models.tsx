import { useEffect, useMemo, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import { useStore, toggleSaveP } from "../../lib/store";
import Header, { HEADER_H } from "../../components/Header";

type Model = { id: string; name: string; category?: string; image_url?: string; downloads?: number };
const CATS = ["All", "Animals", "Toys", "Home & Decor", "Gadgets", "Art", "Tools", "Miniatures", "Vehicles", "Education"];

export default function Models() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [models, setModels] = useState<Model[]>([]);
  const [cat, setCat] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from("models").select("*").order("name").limit(60);
        setModels((data as any) ?? []);
      } catch { setModels([]); }
      setLoading(false);
    })();
  }, []);

  const list = useMemo(() => (cat === "All" ? models : models.filter((m) => m.category === cat)), [models, cat]);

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
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={[styles.title, { color: c.label }]}>Models</Text>
                <Pressable style={[styles.upload, { backgroundColor: c.label }]}>
                  <Ionicons name="add" size={16} color={c.bg} />
                  <Text style={{ color: c.bg, fontWeight: "700", fontSize: 14 }}>Upload</Text>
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
          renderItem={({ item }) => <ModelCard m={item} c={c} />}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 50, paddingHorizontal: 30, gap: 12 }}>
              <View style={[styles.emptyIcn, { backgroundColor: c.fill }]}>
                <Ionicons name="cube-outline" size={30} color={c.label2} />
              </View>
              <Text style={{ color: c.label, fontWeight: "700", fontSize: 17 }}>No models in {cat} yet</Text>
              <Text style={{ color: c.label2, textAlign: "center" }}>Free STL community models will appear here. Be the first to upload one.</Text>
              <Pressable style={[styles.uploadBig, { backgroundColor: c.accent }]}>
                <Text style={{ color: c.accentFg, fontWeight: "700" }}>Upload a model</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

function ModelCard({ m, c }: { m: Model; c: any }) {
  const saved = useStore((s) => s.savedP.includes(m.id));
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={[styles.ph, { backgroundColor: c.ph }]}>
        {m.image_url ? <Image source={{ uri: m.image_url }} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : null}
        <View style={styles.freeBadge}><Text style={{ color: "#1E6B34", fontSize: 10, fontWeight: "800" }}>FREE</Text></View>
        <Pressable hitSlop={8} style={styles.heart} onPress={() => toggleSaveP(m.id)}>
          <Ionicons name={saved ? "heart" : "heart-outline"} size={16} color={saved ? c.heart : "#fff"} />
        </Pressable>
      </View>
      <Text numberOfLines={1} style={{ color: c.label, fontWeight: "600", fontSize: 13.5 }}>{m.name}</Text>
      <Text style={{ color: c.label2, fontSize: 11 }}>{m.downloads ?? 0} downloads</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  upload: { flexDirection: "row", alignItems: "center", gap: 4, height: 36, paddingHorizontal: 14, borderRadius: 999 },
  chip: { height: 32, paddingHorizontal: 14, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  ph: { aspectRatio: 1, borderRadius: 18, overflow: "hidden", position: "relative" },
  freeBadge: { position: "absolute", top: 8, left: 8, backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  heart: { position: "absolute", top: 8, right: 8, width: 30, height: 30, borderRadius: 15, backgroundColor: "rgba(0,0,0,0.32)", alignItems: "center", justifyContent: "center" },
  emptyIcn: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  uploadBig: { height: 42, paddingHorizontal: 20, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
