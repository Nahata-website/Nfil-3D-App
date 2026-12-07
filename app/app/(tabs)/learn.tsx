import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../lib/theme";
import { useStore } from "../../lib/store";
import Header, { HEADER_H } from "../../components/Header";
import { QUIZ } from "../../components/banners";

const GUIDES: { title: string; sub: string; icon: any }[] = [
  { title: "Your first print", sub: "All printers · 6 steps", icon: "print-outline" },
  { title: "Storing filament", sub: "Filaments · 4 steps", icon: "cube-outline" },
  { title: "Choosing a material", sub: "PLA+, PETG, ABS, TPU", icon: "color-filter-outline" },
  { title: "3D pen: getting started", sub: "3D pens · 5 steps", icon: "brush-outline" },
  { title: "Pen refills and colours", sub: "Refills · 3 steps", icon: "color-palette-outline" },
  { title: "Bed adhesion tips", sub: "Troubleshooting · 5 steps", icon: "build-outline" },
];

export default function Learn() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const dark = useStore((s) => s.theme) === "dark";

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 10, paddingHorizontal: 18, paddingBottom: 32, gap: 20 }}
      >
        <Text style={[styles.title, { color: c.label }]}>Learn</Text>

        <Pressable onPress={() => router.push("/quiz")}>
          <Image source={dark ? QUIZ.dark : QUIZ.light} style={styles.quiz} contentFit="cover" transition={150} />
        </Pressable>

        <View style={{ gap: 12 }}>
          <Text style={[styles.secTitle, { color: c.label }]}>Guides</Text>
          <View style={[styles.group, { backgroundColor: c.card, borderColor: c.sep }]}>
            {GUIDES.map((g, i) => (
              <Pressable key={g.title} style={[styles.cell, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
                <View style={[styles.gi, { backgroundColor: c.ph }]}>
                  <Ionicons name={g.icon} size={20} color="#E0A400" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.label, fontWeight: "600", fontSize: 15 }}>{g.title}</Text>
                  <Text style={{ color: c.label2, fontSize: 13, marginTop: 1 }}>{g.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.label2} />
              </Pressable>
            ))}
          </View>
        </View>

        <Text style={{ color: c.label2, fontSize: 12, textAlign: "center" }}>More guides from the NFIL3D product team.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  quiz: { width: "100%", aspectRatio: 1700 / 800, borderRadius: 22, overflow: "hidden" },
  secTitle: { fontSize: 20, fontWeight: "700" },
  group: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, overflow: "hidden" },
  cell: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  gi: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
