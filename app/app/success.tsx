import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams, Stack } from "expo-router";
import { useColors } from "../lib/theme";
import { inr } from "../lib/supabase";

export default function Success() {
  const c = useColors();
  const router = useRouter();
  const { id, total, mode } = useLocalSearchParams<{ id?: string; total?: string; mode?: string }>();
  const no = id ? "#" + String(id).slice(0, 8).toUpperCase() : "#NFIL3D";

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={st.wrap}>
        <View style={[st.tick, { backgroundColor: "#E6F4EA" }]}>
          <Ionicons name="checkmark" size={56} color="#1E9E4A" />
        </View>
        <Text style={[st.h, { color: c.label }]}>Order placed!</Text>
        <Text style={{ color: c.label2, textAlign: "center", fontSize: 15, lineHeight: 22 }}>
          {mode === "cod"
            ? "Your order is confirmed. Pay cash when it arrives."
            : "Payment received. Your order is confirmed."}
        </Text>

        <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Row c={c} k="Order number" v={no} />
          {total ? <Row c={c} k="Total" v={inr(Number(total))} bold /> : null}
          <Row c={c} k="Status" v={mode === "cod" ? "Confirmed (COD)" : "Paid"} />
        </View>

        <Text style={{ color: c.label2, fontSize: 13, textAlign: "center" }}>
          We’ll notify you as your order is packed and shipped.
        </Text>
      </View>

      <View style={[st.bar, { backgroundColor: c.bg }]}>
        <Pressable style={[st.ghost, { borderColor: c.sep }]} onPress={() => router.replace({ pathname: "/orders", params: id ? { placed: id } : {} })}>
          <Text style={{ color: c.label, fontWeight: "700" }}>View order</Text>
        </Pressable>
        <Pressable style={[st.cta, { backgroundColor: c.accent }]} onPress={() => router.replace("/(tabs)")}>
          <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 16 }}>Continue shopping</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Row({ c, k, v, bold }: any) {
  return (
    <View style={st.row}>
      <Text style={{ color: c.label2 }}>{k}</Text>
      <Text style={{ color: c.label, fontWeight: bold ? "800" : "600" }}>{v}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 16 },
  tick: { width: 104, height: 104, borderRadius: 52, alignItems: "center", justifyContent: "center" },
  h: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  card: { width: "100%", borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 16, gap: 10, marginTop: 6 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  bar: { flexDirection: "row", gap: 12, padding: 16, paddingBottom: 30 },
  ghost: { flex: 1, borderWidth: 1.5, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 15 },
  cta: { flex: 1.4, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 15 },
});
