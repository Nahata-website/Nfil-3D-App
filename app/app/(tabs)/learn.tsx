import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Header, { HEADER_H } from "../../components/Header";
import { QUIZ } from "../../components/banners";
import { useStore } from "../../lib/store";
import { useColors } from "../../lib/theme";

const groups = [
  { title: "Printer resources", items: [
    ["Get started", "get-started"], ["Mini-N brochure", "mini-n"],
    ["N1 brochure", "n1"], ["N2 brochure", "n2"], ["Printing articles", "blog-page"],
  ] },
  { title: "Customer services", items: [
    ["Technical support", "support-2"], ["Register a warranty", "register-your-warranty"],
    ["Shipping and delivery", "shipping-policy"], ["Returns and refunds", "return-refund-policy"],
  ] },
];

export default function Learn() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const dark = useStore((s) => s.theme) === "dark";
  const [failed, setFailed] = useState("");

  async function openResource(path: string) {
    setFailed("");
    try {
      await Linking.openURL(`https://nfil3d.com/${path}/`);
    } catch {
      setFailed(path);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + HEADER_H, paddingHorizontal: 18, paddingBottom: 110, gap: 20 }}>
        <Text style={[styles.title, { color: c.label }]}>Learn</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Open rewards quiz" onPress={() => router.push("/quiz")}>
          <Image source={dark ? QUIZ.dark : QUIZ.light} style={{ width: "100%", aspectRatio: 2, borderRadius: 20 }} contentFit="cover" />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/filament-cost")} style={[styles.tool, { backgroundColor: c.accent }]}>
          <Text style={[styles.heading, { color: c.accentFg }]}>Filament cost calculator</Text>
          <Text style={{ color: c.accentFg }}>Material cost of any print, in rupees →</Text>
        </Pressable>
        {groups.map(group => (
          <View key={group.title} style={{ gap: 8 }}>
            <Text style={[styles.heading, { color: c.label }]}>{group.title}</Text>
            <View style={[styles.group, { borderColor: c.sep, backgroundColor: c.card }]}>
              {group.items.map(([label, path], i) => (
                <View key={path}>
                  <Pressable accessibilityRole="link" accessibilityHint="Opens the NFIL3D website" onPress={() => openResource(path)}
                    style={[styles.row, { borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: c.sep }]}>
                    <Text style={{ color: c.label, flex: 1 }}>{label}</Text>
                    <Text accessible={false} style={{ color: c.label2 }}>↗</Text>
                  </Pressable>
                  {failed === path && <Text accessibilityRole="alert" selectable style={{ color: c.bad, padding: 12 }}>Open nfil3d.com/{path}/ in your browser.</Text>}
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  heading: { fontSize: 19, fontWeight: "700" },
  tool: { borderRadius: 16, padding: 18, gap: 6 },
  group: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  row: { padding: 15, flexDirection: "row", alignItems: "center" },
});
