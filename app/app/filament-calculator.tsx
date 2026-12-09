import { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useColors } from "../lib/theme";

const MATERIALS = [
  { name: "PLA+", density: 1.24, defaultPrice: 999 },
  { name: "PETG", density: 1.27, defaultPrice: 1099 },
  { name: "TPU", density: 1.21, defaultPrice: 1499 },
  { name: "ABS+", density: 1.04, defaultPrice: 1099 },
  { name: "Nylon", density: 1.14, defaultPrice: 2199 },
];

export default function FilamentCalculatorScreen() {
  const c = useColors();
  const router = useRouter();
  const [mat, setMat] = useState(MATERIALS[0]);
  const [spoolPrice, setSpoolPrice] = useState("999");
  const [spoolGrams, setSpoolGrams] = useState("1000");
  const [printGrams, setPrintGrams] = useState("120");
  const [printHours, setPrintHours] = useState("4.5");

  const stats = useMemo(() => {
    const price = Math.max(0, parseFloat(spoolPrice) || 0);
    const totalG = Math.max(1, parseFloat(spoolGrams) || 1000);
    const usedG = Math.max(0, parseFloat(printGrams) || 0);
    const hrs = Math.max(0, parseFloat(printHours) || 0);

    const materialCost = (usedG / totalG) * price;
    // Typical 120W average printer draw at ₹8/kWh
    const powerCost = hrs * 0.12 * 8;
    const totalCost = materialCost + powerCost;
    // 1.75mm filament area = pi * (0.0875 cm)^2 = 0.02405 cm^2
    const meters = usedG / (mat.density * 0.02405 * 100);
    const printsPerSpool = usedG > 0 ? Math.floor(totalG / usedG) : 0;

    return { materialCost, powerCost, totalCost, meters, printsPerSpool };
  }, [mat, spoolPrice, spoolGrams, printGrams, printHours]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Print Cost Calculator", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <View style={[st.heroCard, { backgroundColor: "#000000", borderColor: "rgba(255,255,255,0.14)", borderWidth: 1 }]}>
          <Text style={{ color: "#F7D347", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>ESTIMATED PRINT COST</Text>
          <Text style={{ color: "#fff", fontSize: 38, fontWeight: "900", fontVariant: ["tabular-nums"], letterSpacing: -0.8 }}>₹{stats.totalCost.toFixed(2)}</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
            <View style={st.metricPill}><Text style={st.metricT}>Material ₹{stats.materialCost.toFixed(1)}</Text></View>
            <View style={st.metricPill}><Text style={st.metricT}>Power ₹{stats.powerCost.toFixed(1)}</Text></View>
            <View style={st.metricPill}><Text style={st.metricT}>~{stats.meters.toFixed(1)}m</Text></View>
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[st.hd, { color: c.label2 }]}>MATERIAL TYPE</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {MATERIALS.map((m) => {
              const on = mat.name === m.name;
              return (
                <Pressable
                  key={m.name}
                  onPress={() => { setMat(m); setSpoolPrice(String(m.defaultPrice)); }}
                  style={[st.chip, { backgroundColor: on ? c.accent : c.fill }]}
                >
                  <Text style={{ color: on ? "#111" : c.label, fontWeight: "700", fontSize: 13 }}>{m.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
          <View style={st.row}>
            <Text style={[st.lbl, { color: c.label }]}>Spool Price (₹)</Text>
            <TextInput value={spoolPrice} onChangeText={setSpoolPrice} keyboardType="numeric" style={[st.num, { color: c.label, backgroundColor: c.fill }]} />
          </View>
          <View style={[st.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
            <Text style={[st.lbl, { color: c.label }]}>Spool Weight (grams)</Text>
            <TextInput value={spoolGrams} onChangeText={setSpoolGrams} keyboardType="numeric" style={[st.num, { color: c.label, backgroundColor: c.fill }]} />
          </View>
          <View style={[st.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
            <Text style={[st.lbl, { color: c.label }]}>Model Weight (grams)</Text>
            <TextInput value={printGrams} onChangeText={setPrintGrams} keyboardType="numeric" style={[st.num, { color: c.label, backgroundColor: c.fill }]} />
          </View>
          <View style={[st.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
            <Text style={[st.lbl, { color: c.label }]}>Print Time (hours)</Text>
            <TextInput value={printHours} onChangeText={setPrintHours} keyboardType="numeric" style={[st.num, { color: c.label, backgroundColor: c.fill }]} />
          </View>
        </View>

        <View style={[st.infoCard, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Ionicons name="cube-outline" size={20} color="#F7D347" />
          <Text style={{ color: c.label, fontSize: 14, flex: 1 }}>
            You can print roughly <Text style={{ fontWeight: "800" }}>{stats.printsPerSpool}</Text> copies of this model from one {spoolGrams || "1000"}g {mat.name} spool.
          </Text>
        </View>

        <Pressable onPress={() => router.push("/(tabs)/shop")} style={[st.cta, { backgroundColor: c.accent }]}>
          <Text style={{ color: "#111", fontWeight: "800", fontSize: 15 }}>Shop {mat.name} Filaments</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  heroCard: { borderRadius: 24, padding: 20, gap: 4 },
  metricPill: { backgroundColor: "rgba(255,255,255,0.10)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  metricT: { color: "rgba(255,255,255,0.88)", fontSize: 12, fontWeight: "700", fontVariant: ["tabular-nums"] },
  hd: { fontSize: 12, fontWeight: "700", letterSpacing: 0.4, marginLeft: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  card: { borderRadius: 16, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingVertical: 12 },
  lbl: { fontSize: 15, fontWeight: "600" },
  num: { minWidth: 88, textAlign: "right", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, fontSize: 15, fontWeight: "700" },
  infoCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  cta: { borderRadius: 14, paddingVertical: 14, alignItems: "center" },
});
