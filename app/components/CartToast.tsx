import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getLastCartToast, subscribeCartToast, useStore, cartCount } from "../lib/store";
import { useLayout } from "../lib/layout";
import { useIsDark } from "../lib/theme";
import LiquidGlass from "./LiquidGlass";

export default function CartToast() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { dockMaxW } = useLayout();
  const dark = useIsDark();
  const count = useStore(cartCount);
  const [itemName, setItemName] = useState<string | null>(null);
  const slideY = useRef(new Animated.Value(28)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<any>(null);

  useEffect(() => {
    const unsub = subscribeCartToast(() => {
      const ev = getLastCartToast();
      if (!ev) return;
      setItemName(ev.name);
      slideY.setValue(24);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(slideY, { toValue: 0, friction: 7, tension: 180, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(slideY, { toValue: 18, duration: 180, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
        ]).start(() => setItemName(null));
      }, 2400);
    });
    return () => {
      unsub();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [slideY, opacity]);

  if (!itemName) return null;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        st.wrap,
        { bottom: Math.max(insets.bottom, 12) + 72, opacity, transform: [{ translateY: slideY }] },
      ]}
    >
      <LiquidGlass style={[st.pill, { maxWidth: dockMaxW, width: "100%", alignSelf: "center" }]}>
        <Pressable
          onPress={() => { setItemName(null); router.push("/cart"); }}
          style={st.pillInner}
        >
          <View style={st.check}>
            <Ionicons name="checkmark" size={14} color="#fff" />
          </View>
          <Text numberOfLines={1} style={[st.txt, { color: "#FFFFFF" }]}>
            Added <Text style={{ fontWeight: "800" }}>{itemName}</Text>
          </Text>
          <View style={st.cta}>
            <Text style={st.ctaT}>Cart ({count})</Text>
            <Ionicons name="arrow-forward" size={13} color="#111" />
          </View>
        </Pressable>
      </LiquidGlass>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16, zIndex: 45 },
  pill: {
    borderRadius: 999,
    backgroundColor: "#000000",
    borderColor: "rgba(255,255,255,0.18)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 12,
  },
  pillInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  check: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#10B981", alignItems: "center", justifyContent: "center" },
  txt: { fontSize: 12.5, flex: 1 },
  cta: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#F7D347", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  ctaT: { color: "#111", fontSize: 12, fontWeight: "800" },
});
