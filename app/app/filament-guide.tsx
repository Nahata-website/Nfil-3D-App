import { useRef, useState } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useColors } from "../lib/theme";

const PROFILES = [
  {
    key: "PLA+",
    badge: "Beginner Friendly",
    color: "#10B981",
    nozzle: "200–220 °C",
    bed: "55–65 °C",
    speed: "60–150 mm/s",
    fan: "100% after Layer 2",
    enclosure: "Not required",
    surface: "Textured PEI / Glass + Glue",
    bestFor: "Everyday prototypes, cosplay, architectural models, vibrant solid & silk finishes.",
  },
  {
    key: "HS PLA+",
    badge: "High-Speed Ready",
    color: "#F59E0B",
    nozzle: "215–230 °C",
    bed: "60 °C",
    speed: "200–500 mm/s",
    fan: "100% High Flow",
    enclosure: "Not required",
    surface: "Textured PEI",
    bestFor: "Rapid prints on high-speed CoreXY / Klipper printers with crisp overhangs.",
  },
  {
    key: "PETG",
    badge: "Tough & Weatherproof",
    color: "#0A84FF",
    nozzle: "230–250 °C",
    bed: "75–85 °C",
    speed: "40–100 mm/s",
    fan: "30–50%",
    enclosure: "Optional",
    surface: "Textured PEI + Release agent",
    bestFor: "Functional brackets, outdoor parts, water-resistant enclosures, mechanical clips.",
  },
  {
    key: "TPU",
    badge: "Flexible 95A",
    color: "#AF52DE",
    nozzle: "215–235 °C",
    bed: "50–60 °C",
    speed: "20–45 mm/s",
    fan: "50–80%",
    enclosure: "Not required",
    surface: "PEI / Blue Painter Tape",
    bestFor: "Phone cases, RC tires, shock-absorbing mounts, gaskets, wearables.",
  },
  {
    key: "ABS+",
    badge: "Heat Resistant",
    color: "#FF521B",
    nozzle: "240–260 °C",
    bed: "95–105 °C",
    speed: "50–120 mm/s",
    fan: "0–20%",
    enclosure: "Recommended",
    surface: "PEI + ABS Slurry / Glue",
    bestFor: "Automotive interior parts, enclosures, heat-exposed jigs up to 95°C.",
  },
  {
    key: "Nylon",
    badge: "Engineering Grade",
    color: "#5856D6",
    nozzle: "255–275 °C",
    bed: "80–100 °C",
    speed: "35–70 mm/s",
    fan: "0–15%",
    enclosure: "Recommended + Dry Box",
    surface: "Garolite / PVA Glue",
    bestFor: "Gears, high-load brackets, low-friction bushings, industrial tooling.",
  },
];

export default function FilamentGuideScreen() {
  const c = useColors();
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;

  const select = (next: number) => {
    if (next === idx) return;
    fade.setValue(0.35);
    setIdx(next);
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  };

  const p = PROFILES[idx];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Material & Nozzle Guide", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {PROFILES.map((item, i) => {
            const on = i === idx;
            return (
              <Pressable
                key={item.key}
                onPress={() => select(i)}
                style={[st.chip, { backgroundColor: on ? item.color : c.fill }]}
              >
                <Text style={{ color: on ? "#fff" : c.label, fontWeight: "800", fontSize: 13 }}>{item.key}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Animated.View style={{ opacity: fade, gap: 14 }}>
          <View style={[st.hero, { backgroundColor: "#141418" }]}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ color: "#fff", fontSize: 28, fontWeight: "900" }}>{p.key}</Text>
              <View style={[st.badge, { backgroundColor: p.color }]}>
                <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>{p.badge}</Text>
              </View>
            </View>
            <Text style={{ color: "rgba(255,255,255,0.78)", fontSize: 13.5, lineHeight: 20 }}>{p.bestFor}</Text>
          </View>

          <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
            {[
              ["thermometer-outline", "Nozzle Temp", p.nozzle],
              ["flame-outline", "Bed Temp", p.bed],
              ["speedometer-outline", "Print Speed", p.speed],
              ["sync-outline", "Cooling Fan", p.fan],
              ["cube-outline", "Enclosure", p.enclosure],
              ["layers-outline", "Bed Surface", p.surface],
            ].map(([icon, label, val], i) => (
              <View key={label} style={[st.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
                <Ionicons name={icon as any} size={18} color={p.color} />
                <Text style={{ color: c.label2, fontSize: 14, flex: 1 }}>{label}</Text>
                <Text style={{ color: c.label, fontSize: 14, fontWeight: "700" }}>{val}</Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <Pressable onPress={() => router.push("/(tabs)/shop")} style={[st.cta, { backgroundColor: c.accent }]}>
          <Text style={{ color: "#111", fontWeight: "800", fontSize: 15 }}>Shop {p.key} Filaments</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  chip: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: 999 },
  hero: { borderRadius: 20, padding: 18, gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  card: { borderRadius: 16, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 13 },
  cta: { borderRadius: 14, paddingVertical: 14, alignItems: "center" },
});
