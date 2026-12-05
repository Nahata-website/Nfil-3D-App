// Frosted-glass app header — sticky, translucent, colour from the page shows through.
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useColors } from "../lib/theme";
import { useStore, cartCount, toggleTheme } from "../lib/store";

export default function Header({ title }: { title?: string }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const count = useStore(cartCount);
  const theme = useStore((s) => s.theme);

  return (
    <BlurView
      intensity={40}
      tint={c.glassTint}
      style={[styles.wrap, { paddingTop: insets.top + 6, backgroundColor: c.glass, borderBottomColor: c.sep }]}
    >
      <Text style={[styles.logo, { color: c.label }]}>
        <Text style={{ color: c.accent }}>N</Text>FIL
        <Text style={{ fontWeight: "900" }}>3D</Text>
      </Text>
      <View style={styles.actions}>
        <Pressable hitSlop={8} onPress={toggleTheme}>
          <Ionicons name={theme === "dark" ? "sunny-outline" : "moon-outline"} size={22} color={c.label} />
        </Pressable>
        <Pressable hitSlop={8} onPress={() => router.push("/notifications")}>
          <Ionicons name="notifications-outline" size={23} color={c.label} />
        </Pressable>
        <Pressable hitSlop={8} onPress={() => router.push("/cart")}>
          <Ionicons name="cart-outline" size={24} color={c.label} />
          {count > 0 && (
            <View style={[styles.badge, { backgroundColor: c.accent }]}>
              <Text style={styles.badgeT}>{count}</Text>
            </View>
          )}
        </Pressable>
      </View>
    </BlurView>
  );
}

export const HEADER_H = 54; // content paddingTop should add this + insets.top

const styles = StyleSheet.create({
  wrap: {
    position: "absolute", top: 0, left: 0, right: 0, zIndex: 30,
    paddingHorizontal: 20, paddingBottom: 10,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  logo: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  actions: { flexDirection: "row", alignItems: "center", gap: 18 },
  badge: {
    position: "absolute", top: -6, right: -7, minWidth: 16, height: 16, borderRadius: 8,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 3,
  },
  badgeT: { color: "#111", fontSize: 10, fontWeight: "800" },
});
