import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, ViewStyle } from "react-native";

// Buttery spring-physics reveal matching iOS/Framer prototype motion.
export default function Reveal({
  children,
  delay = 0,
  distance = 20,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const spring = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(spring, {
          toValue: 1,
          damping: 18,
          stiffness: 150,
          mass: 0.9,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [delay, spring, opacity]);

  const translateY = spring.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  const scale = spring.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }, { scale }] }]}>
      {children}
    </Animated.View>
  );
}
