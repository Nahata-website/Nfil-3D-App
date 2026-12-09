// Apple Liquid Glass functional-layer surface (dickwu/apple-design-skill -> references/hig/liquid-glass.md).
// Used ONLY on floating controls/navigation (Header, Tab Dock, Toast, Floating Buttons) — never in the content layer.
import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { useIsDark } from "../lib/theme";

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: "regular" | "clear";
};

export function useReduceTransparency(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    let alive = true;
    if (Platform.OS === "ios") {
      AccessibilityInfo.isReduceTransparencyEnabled?.()
        .then((v) => { if (alive) setReduce(!!v); })
        .catch(() => {});
      const sub = AccessibilityInfo.addEventListener?.("reduceTransparencyChanged" as any, (v: boolean) => {
        if (alive) setReduce(!!v);
      });
      return () => { alive = false; sub?.remove?.(); };
    }
    if (Platform.OS === "web" && typeof window !== "undefined" && typeof window.matchMedia === "function") {
      const mq = window.matchMedia("(prefers-reduced-transparency: reduce), (prefers-contrast: more)");
      setReduce(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReduce(e.matches);
      mq.addEventListener?.("change", onChange);
      return () => { alive = false; mq.removeEventListener?.("change", onChange); };
    }
  }, []);

  return reduce;
}

export default function LiquidGlass({ children, style, variant = "regular" }: Props) {
  const dark = useIsDark();
  const reduceTransparency = useReduceTransparency();

  const opaqueBg = dark ? "#1A1A20" : "#FFFFFF";
  const fillBg = reduceTransparency || Platform.OS === "android"
    ? opaqueBg
    : variant === "clear"
      ? (dark ? "rgba(24, 24, 30, 0.42)" : "rgba(255, 255, 255, 0.36)")
      : (dark ? "rgba(24, 24, 30, 0.72)" : "rgba(255, 255, 255, 0.74)");

  const borderCol = reduceTransparency
    ? (dark ? "#2C2C34" : "#D1D1D6")
    : (dark ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.65)");

  const webBackdrop =
    Platform.OS === "web" && !reduceTransparency
      ? ({
          backdropFilter: variant === "clear" ? "blur(16px) saturate(145%)" : "blur(24px) saturate(155%)",
          WebkitBackdropFilter: variant === "clear" ? "blur(16px) saturate(145%)" : "blur(24px) saturate(155%)",
          boxShadow: dark
            ? "inset 0 1px 0 rgba(255,255,255,0.16), 0 10px 28px rgba(0,0,0,0.28)"
            : "inset 0 1px 0 rgba(255,255,255,0.75), 0 10px 28px rgba(0,0,0,0.10)",
        } as any)
      : undefined;

  if (Platform.OS === "ios" && !reduceTransparency) {
    return (
      <BlurView
        intensity={variant === "clear" ? 32 : 58}
        tint={dark ? "dark" : "light"}
        style={[
          st.base,
          { backgroundColor: fillBg, borderColor: borderCol },
          style,
        ]}
      >
        {children}
      </BlurView>
    );
  }

  return (
    <View
      style={[
        st.base,
        { backgroundColor: fillBg, borderColor: borderCol },
        webBackdrop,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const st = StyleSheet.create({
  base: {
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
});
