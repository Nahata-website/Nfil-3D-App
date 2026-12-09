// Floating pill-dock app header — matches the bottom FloatingPillDock style.
import React, { useEffect, useRef } from "react";
import { Animated, Easing, View, Pressable, StyleSheet, Text } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useColors, useIsDark } from "../lib/theme";
import { useStore, cartCount, toggleTheme } from "../lib/store";
import { useLayout } from "../lib/layout";
import { LOGO, LOGO_ASPECT } from "./banners";

export default function Header({ title }: { title?: string }) {
  const c = useColors();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { contentW } = useLayout();
  const count = useStore(cartCount);
  const theme = useStore((s) => s.theme);
  const dockBg = dark ? "#1A1A20" : "#FFFFFF";
  const iconFg = dark ? "#F2F2F4" : "#141418";
  const btnBg = dark ? "rgba(255,255,255,0.09)" : "rgba(20,20,22,0.06)";

  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    spin.setValue(0);
    pulse.setValue(0);
    Animated.parallel([
      Animated.spring(spin, { toValue: 1, friction: 6, tension: 140, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [theme, spin, pulse]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const iconScale = spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.75, 1.18, 1] });
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1.85] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.6, 0] });
  const isSun = theme === "dark";
  const themeColor = isSun ? "#F7D347" : "#3B82F6";
  const dissolveColor = theme === "light" ? "#F7D347" : "#3B82F6";

  return (
    <View pointerEvents="box-none" style={[styles.outer, { top: insets.top + 8 }]}>
      <View style={[styles.dock, { maxWidth: contentW, width: "100%", alignSelf: "center", backgroundColor: dockBg, borderWidth: StyleSheet.hairlineWidth, borderColor: c.sep }]}>
        <Pressable onPress={() => router.push("/(tabs)")} hitSlop={8} accessibilityRole="button" accessibilityLabel="NFIL3D Home">
          <Image source={dark ? LOGO.dark : LOGO.light} style={styles.logo} contentFit="contain" accessibilityLabel="NFIL3D" />
        </Pressable>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle theme"
            hitSlop={8}
            onPress={toggleTheme}
            style={({ pressed }) => [styles.iconBtn, { backgroundColor: btnBg, overflow: "visible" }, pressed && { transform: [{ scale: 0.88 }] }]}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                styles.orangeDissolve,
                { backgroundColor: dissolveColor, opacity: ringOpacity, transform: [{ scale: ringScale }] },
              ]}
            />
            <Animated.View style={{ transform: [{ rotate }, { scale: iconScale }] }}>
              <Ionicons name={isSun ? "sunny-outline" : "moon-outline"} size={19} color={themeColor} />
            </Animated.View>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            hitSlop={8}
            onPress={() => router.push("/notifications")}
            style={({ pressed }) => [styles.iconBtn, { backgroundColor: btnBg }, pressed && { transform: [{ scale: 0.88 }], backgroundColor: "rgba(247,211,71,0.35)" }]}
          >
            <Ionicons name="notifications-outline" size={19} color={iconFg} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cart"
            hitSlop={8}
            onPress={() => router.push("/cart")}
            style={({ pressed }) => [styles.iconBtn, { backgroundColor: btnBg }, pressed && { transform: [{ scale: 0.88 }], backgroundColor: "rgba(247,211,71,0.35)" }]}
          >
            <Ionicons name="cart-outline" size={20} color={iconFg} />
            {count > 0 && (
              <View style={[styles.badge, { backgroundColor: c.accent }]}>
                <Text style={styles.badgeT}>{count}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export const HEADER_H = 70; // content paddingTop should add this + insets.top

const styles = StyleSheet.create({
  outer: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 30,
  },
  dock: {
    height: 56,
    borderRadius: 30,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  logo: { height: 28, width: 28 * LOGO_ASPECT },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.09)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  orangeDissolve: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FF521B",
  },
  badge: {
    position: "absolute",
    top: -1,
    right: -1,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeT: { color: "#111", fontSize: 10, fontWeight: "800" },
});
