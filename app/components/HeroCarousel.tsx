// Auto-advancing hero banner carousel, theme-switched (light/dark images).
import React, { useEffect, useRef, useState } from "react";
import { Animated, View, ScrollView, Pressable, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useColors } from "../lib/theme";
import { useStore } from "../lib/store";
import { useLayout } from "../lib/layout";
import { HERO, HeroKey } from "./banners";
import LiquidGlass from "./LiquidGlass";

const SLIDES: { key: HeroKey; route: string; bgDark: string; bgLight: string }[] = [
  { key: "ideas", route: "/shop?cat=filament", bgDark: "#0C1524", bgLight: "#F5F6F8" },
  { key: "design", route: "/shop?cat=printer", bgDark: "#101826", bgLight: "#F5F6F8" },
  { key: "imagination", route: "/shop?cat=pen", bgDark: "#121722", bgLight: "#F5F6F8" },
  { key: "printers", route: "/shop?cat=printer", bgDark: "#1E1F23", bgLight: "#F5F6F8" },
];

export default function HeroCarousel() {
  const c = useColors();
  const dark = useStore((s) => s.theme) === "dark";
  const router = useRouter();
  const { heroSize } = useLayout();
  // All 4 hero banners are 1:1 square, so match 1:1 (scaled cleanly for Phone & iPad 9/10/11).
  const W = Math.max(1, heroSize);
  const H = W;
  const ref = useRef<ScrollView>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);

  useEffect(() => {
    const t = setInterval(() => {
      const next = (idxRef.current + 1) % SLIDES.length;
      idxRef.current = next;
      setIdx(next);
      ref.current?.scrollTo({ x: next * W, animated: true });
    }, 4000);
    return () => clearInterval(t);
  }, [W]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / W);
    if (i !== idxRef.current) { idxRef.current = i; setIdx(i); }
  };

  return (
    <View>
      <Animated.ScrollView
        ref={ref as any}
        horizontal
        pagingEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: true }
        )}
        onMomentumScrollEnd={onScroll}
        style={[styles.track, { width: W }]}
      >
        {SLIDES.map((s, i) => {
          const inputRange = [(i - 1) * W, i * W, (i + 1) * W];
          const scale = scrollX.interpolate({ inputRange, outputRange: [0.94, 1, 0.94], extrapolate: "clamp" });
          const opacity = scrollX.interpolate({ inputRange, outputRange: [0.82, 1, 0.82], extrapolate: "clamp" });
          return (
            <Animated.View key={s.key} style={{ width: W, height: H, transform: [{ scale }], opacity }}>
              <Pressable
                onPress={() => router.push(s.route as any)}
                style={{ width: W, height: H, borderRadius: 24, overflow: "hidden", backgroundColor: dark ? s.bgDark : s.bgLight }}
              >
                <Image
                  source={dark ? HERO[s.key].dark : HERO[s.key].light}
                  style={{ width: W, height: H }}
                  contentFit="contain"
                  transition={150}
                />
              </Pressable>
            </Animated.View>
          );
        })}
      </Animated.ScrollView>
      <View style={styles.dotsWrap} pointerEvents="box-none">
        <LiquidGlass variant="clear" style={styles.dotsPill}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i === idx ? (dark ? "#fff" : "#111") : (dark ? "rgba(255,255,255,0.38)" : "rgba(0,0,0,0.28)"), width: i === idx ? 18 : 6 },
              ]}
            />
          ))}
        </LiquidGlass>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { borderRadius: 24 },
  dotsWrap: { position: "absolute", bottom: 12, left: 0, right: 0, alignItems: "center" },
  dotsPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  dot: { height: 6, borderRadius: 3 },
});
