import { View, Text, ScrollView, Pressable, StyleSheet, Linking } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useColors, useIsDark } from "../lib/theme";
import { LOGO } from "../components/banners";

export default function AboutScreen() {
  const c = useColors();
  const dark = useIsDark();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "About NFIL3D", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <View style={[st.brandCard, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Image source={dark ? LOGO.dark : LOGO.light} style={{ width: 130, height: 56 }} contentFit="contain" />
          <Text style={{ color: c.label, fontSize: 18, fontWeight: "800", marginTop: 8 }}>3D Printer Filament & Printers, Made in India</Text>
          <Text style={{ color: c.label2, fontSize: 13, textAlign: "center", lineHeight: 19 }}>
            Version 1.0.0 · High-speed PLA+, PETG, TPU, Nylon, N1/N2/Mini-N 3D printers, 3D pens, and community STL drops.
          </Text>
        </View>

        <View style={[st.group, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Pressable onPress={() => router.push("/filament-calculator")} style={st.row}>
            <Ionicons name="calculator-outline" size={20} color="#F59E0B" />
            <Text style={{ color: c.label, fontSize: 15, fontWeight: "600", flex: 1 }}>Print Cost Calculator</Text>
            <Ionicons name="chevron-forward" size={18} color={c.label2} />
          </Pressable>
          <Pressable onPress={() => router.push("/support")} style={[st.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
            <Ionicons name="help-buoy-outline" size={20} color="#0A84FF" />
            <Text style={{ color: c.label, fontSize: 15, fontWeight: "600", flex: 1 }}>Help & Support</Text>
            <Ionicons name="chevron-forward" size={18} color={c.label2} />
          </Pressable>
          <Pressable onPress={() => Linking.openURL("https://nfil3d.com")} style={[st.row, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
            <Ionicons name="globe-outline" size={20} color="#10B981" />
            <Text style={{ color: c.label, fontSize: 15, fontWeight: "600", flex: 1 }}>Visit nfil3d.com</Text>
            <Ionicons name="open-outline" size={17} color={c.label2} />
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  brandCard: { borderRadius: 20, padding: 24, alignItems: "center", gap: 6, borderWidth: StyleSheet.hairlineWidth },
  group: { borderRadius: 16, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 14 },
});
