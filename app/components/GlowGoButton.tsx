import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { useIsDark } from "../lib/theme";

export default function GlowGoButton({ label = "Go" }: { label?: string }) {
  const dark = useIsDark();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 2800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <View style={st.wrap}>
      <Animated.View style={[st.ringWrap, { transform: [{ rotate }] }]}>
        <Svg width={52} height={52} viewBox="0 0 52 52">
          <Defs>
            <LinearGradient id="iridescentRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FF521B" />
              <Stop offset="25%" stopColor="#F7D347" />
              <Stop offset="50%" stopColor="#38BDF8" />
              <Stop offset="75%" stopColor="#A855F7" />
              <Stop offset="100%" stopColor="#FF521B" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={26}
            cy={26}
            r={23}
            stroke="url(#iridescentRing)"
            strokeWidth={3.2}
            fill="none"
          />
        </Svg>
      </Animated.View>
      <View
        style={[
          st.inner,
          {
            backgroundColor: dark ? "#1A1A20" : "#FFFFFF",
            borderColor: dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.06)",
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
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  ringWrap: {
    position: "absolute",
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
    width: 42,
    height: 42,
    borderRadius: 21,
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
