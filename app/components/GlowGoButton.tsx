import React, { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { useIsDark } from "../lib/theme";

const WEB_CSS_ID = "nfil3d-glow-go-spin";

// Traveling comet-tail border glow inspired by the reference animation:
// subtle base rim + orbiting white -> magenta -> electric-blue glowing arc.
export default function GlowGoButton({ label = "Go" }: { label?: string }) {
  const dark = useIsDark();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (Platform.OS === "web" && typeof document !== "undefined") {
      if (!document.getElementById(WEB_CSS_ID)) {
        const style = document.createElement("style");
        style.id = WEB_CSS_ID;
        style.textContent =
          "@keyframes nfilGlowSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }";
        document.head.appendChild(style);
      }
      return;
    }

    spin.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin, dark]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  const webSpinStyle =
    Platform.OS === "web"
      ? ({
          animationName: "nfilGlowSpin",
          animationDuration: "2.4s",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
        } as any)
      : { transform: [{ rotate }] };

  const webGlowStyle =
    Platform.OS === "web"
      ? ({ filter: "blur(3.5px)" } as any)
      : undefined;

  const r = 23;
  const circ = 2 * Math.PI * r; // ~144.5
  const arcLen = Math.round(circ * 0.42);
  const gapLen = Math.round(circ - arcLen);

  return (
    <View style={st.wrap}>
      {/* Subtle static rim */}
      <Svg width={54} height={54} viewBox="0 0 54 54" style={st.ringWrap}>
        <Circle
          cx={27}
          cy={27}
          r={r}
          stroke={dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.09)"}
          strokeWidth={1.5}
          fill="none"
        />
      </Svg>

      {/* Soft blurred outer aura following the traveling arc */}
      <Animated.View pointerEvents="none" style={[st.ringWrap, webSpinStyle, webGlowStyle]}>
        <Svg width={54} height={54} viewBox="0 0 54 54">
          <Defs>
            <LinearGradient id="cometAura" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#2563EB" stopOpacity="0" />
              <Stop offset="35%" stopColor="#3B82F6" stopOpacity="0.85" />
              <Stop offset="72%" stopColor="#EC4899" stopOpacity="0.95" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={27}
            cy={27}
            r={r}
            stroke="url(#cometAura)"
            strokeWidth={5.5}
            strokeDasharray={`${arcLen} ${gapLen}`}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Crisp bright comet highlight */}
      <Animated.View pointerEvents="none" style={[st.ringWrap, webSpinStyle]}>
        <Svg width={54} height={54} viewBox="0 0 54 54">
          <Defs>
            <LinearGradient id="cometCore" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#2563EB" stopOpacity="0" />
              <Stop offset="35%" stopColor="#60A5FA" stopOpacity="0.9" />
              <Stop offset="72%" stopColor="#F472B6" stopOpacity="1" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={27}
            cy={27}
            r={r}
            stroke="url(#cometCore)"
            strokeWidth={2.4}
            strokeDasharray={`${arcLen} ${gapLen}`}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Inner dark/light pill core */}
      <View
        style={[
          st.inner,
          {
            backgroundColor: dark ? "#0D0D11" : "#FFFFFF",
            borderColor: dark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.06)",
          },
        ]}
      >
        <Text style={[st.text, { color: dark ? "#FFFFFF" : "#111114" }]}>{label}</Text>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  ringWrap: {
    position: "absolute",
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
});
