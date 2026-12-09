import { useEffect, useRef } from "react";
import { Animated, View, StyleSheet, ViewStyle } from "react-native";
import { useColors } from "../lib/theme";
import { useLayout } from "../lib/layout";

export function SkeletonBox({ style }: { style?: ViewStyle | ViewStyle[] }) {
  const c = useColors();
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[{ backgroundColor: c.fill, opacity, borderRadius: 12 }, style]} />;
}

export function ProductGridSkeleton({ topPad, count = 6 }: { topPad: number; count?: number }) {
  const { cols, contentW, px, gridGap } = useLayout();
  const rows = Math.ceil(count / cols);
  return (
    <View style={{ paddingTop: topPad, paddingHorizontal: px, gap: 16, maxWidth: contentW, width: "100%", alignSelf: "center" }}>
      <SkeletonBox style={{ width: 120, height: 34, borderRadius: 10 }} />
      <SkeletonBox style={{ width: "100%", height: 46, borderRadius: 13 }} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <SkeletonBox style={{ flex: 1, height: 40, borderRadius: 12 }} />
        <SkeletonBox style={{ flex: 1, height: 40, borderRadius: 12 }} />
        <SkeletonBox style={{ flex: 1, height: 40, borderRadius: 12 }} />
      </View>
      {Array.from({ length: rows }).map((_, r) => (
        <View key={r} style={{ flexDirection: "row", gap: gridGap }}>
          {Array.from({ length: cols }).map((__, col) => (
            <View key={col} style={{ flex: 1, gap: 8 }}>
              <SkeletonBox style={{ width: "100%", aspectRatio: 1, borderRadius: 24 }} />
              <SkeletonBox style={{ width: "85%", height: 14, borderRadius: 6 }} />
              <SkeletonBox style={{ width: "50%", height: 14, borderRadius: 6 }} />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function HomeSkeleton({ topPad }: { topPad: number }) {
  const { contentW, px, gridGap } = useLayout();
  return (
    <View style={{ paddingTop: topPad, paddingHorizontal: px, gap: 20, maxWidth: contentW, width: "100%", alignSelf: "center" }}>
      <SkeletonBox style={{ width: "100%", height: 240, borderRadius: 24 }} />
      <View style={{ flexDirection: "row", gap: 12 }}>
        <SkeletonBox style={{ flex: 1, height: 146, borderRadius: 24 }} />
        <SkeletonBox style={{ flex: 1, height: 146, borderRadius: 24 }} />
      </View>
      <SkeletonBox style={{ width: "100%", height: 74, borderRadius: 22 }} />
      <View style={{ flexDirection: "row", gap: gridGap }}>
        <SkeletonBox style={{ flex: 1, aspectRatio: 1, borderRadius: 24 }} />
        <SkeletonBox style={{ flex: 1, aspectRatio: 1, borderRadius: 24 }} />
      </View>
    </View>
  );
}
