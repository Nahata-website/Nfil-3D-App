// Floating pill-dock app header — matches the bottom FloatingPillDock style.
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, View, Pressable, StyleSheet, Text } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useColors, useIsDark } from "../lib/theme";
import { useStore, cartCount, toggleTheme } from "../lib/store";
import { useLayout } from "../lib/layout";
import { LOGO, LOGO_ASPECT } from "./banners";
import LiquidGlass from "./LiquidGlass";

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
  const btnBg = dark ? "rgba(255,255,255,0.11)" : "rgba(20,20,22,0.06)";

  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const badgePop = useRef(new Animated.Value(1)).current;
  const firstRender = useRef(true);
  const prevCount = useRef(count);

  const [hasUnreadNotif, setHasUnreadNotif] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem("nfil3d_notif_seen_v1")
      .then((v) => { if (v === "1") setHasUnreadNotif(false); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (count > prevCount.current) {
      badgePop.setValue(0.65);
      Animated.spring(badgePop, { toValue: 1, friction: 4, tension: 220, useNativeDriver: true }).start();
    }
    prevCount.current = count;
  }, [count, badgePop]);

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
      <LiquidGlass style={[styles.dock, { maxWidth: contentW, width: "100%", alignSelf: "center" }]}>
        <Pressable onPress={() => router.push("/(tabs)")} hitSlop={8} accessibilityRole="button" accessibilityLabel="NFIL3D Home" style={styles.brandBtn}>
          <Image source={dark ? LOGO.dark : LOGO.light} style={styles.logo} contentFit="contain" accessibilityLabel="NFIL3D" />
          {title ? (
            <Text numberOfLines={1} style={[styles.titleTag, { color: iconFg }]}>
              · {title}
            </Text>
          ) : null}
        </Pressable>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search Shop"
            hitSlop={6}
            onPress={() => router.push("/(tabs)/shop")}
            style={({ pressed }) => [styles.iconBtn, { backgroundColor: btnBg }, pressed && { transform: [{ scale: 0.9 }], backgroundColor: "rgba(247,211,71,0.35)" }]}
          >
            <Ionicons name="search-outline" size={19} color={iconFg} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle theme"
            hitSlop={6}
            onPress={toggleTheme}
            style={({ pressed }) => [styles.iconBtn, { backgroundColor: btnBg, overflow: "visible" }, pressed && { transform: [{ scale: 0.9 }] }]}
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
            hitSlop={6}
            onPress={() => {
              setHasUnreadNotif(false);
              AsyncStorage.setItem("nfil3d_notif_seen_v1", "1").catch(() => {});
              router.push("/notifications");
            }}
            style={({ pressed }) => [styles.iconBtn, { backgroundColor: btnBg }, pressed && { transform: [{ scale: 0.9 }], backgroundColor: "rgba(247,211,71,0.35)" }]}
          >
            <Ionicons name="notifications-outline" size={19} color={iconFg} />
            {hasUnreadNotif && <View style={[styles.notifDot, { borderColor: dockBg }]} />}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={count > 0 ? `Cart with ${count} items` : "Cart"}
            hitSlop={6}
            onPress={() => router.push("/cart")}
            style={({ pressed }) => [styles.iconBtn, { backgroundColor: btnBg }, pressed && { transform: [{ scale: 0.9 }], backgroundColor: "rgba(247,211,71,0.35)" }]}
          >
            <Ionicons name="cart-outline" size={20} color={iconFg} />
            {count > 0 && (
              <Animated.View style={[styles.badge, { backgroundColor: c.accent, borderColor: dockBg, transform: [{ scale: badgePop }] }]}>
                <Text style={styles.badgeT}>{count}</Text>
              </Animated.View>
            )}
          </Pressable>
        </View>
      </LiquidGlass>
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
    height: 58,
    borderRadius: 29,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  brandBtn: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  logo: { height: 28, width: 28 * LOGO_ASPECT },
  titleTag: { fontSize: 13, fontWeight: "700", opacity: 0.75 },
  actions: { flexDirection: "row", alignItems: "center", gap: 7 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.09)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  orangeDissolve: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FF521B",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeT: { color: "#111", fontSize: 10, fontWeight: "800" },
  notifDot: {
    position: "absolute",
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FF521B",
    borderWidth: 1.5,
  },
});
