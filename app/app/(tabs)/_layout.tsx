import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsDark } from "../../lib/theme";
import { useLayout } from "../../lib/layout";
import CartToast from "../../components/CartToast";
import LiquidGlass from "../../components/LiquidGlass";

const TAB_ICONS: Record<string, { active: any; inactive: any; label: string }> = {
  index: { active: "home", inactive: "home-outline", label: "Home" },
  shop: { active: "grid", inactive: "grid-outline", label: "Shop" },
  models: { active: "cube", inactive: "cube-outline", label: "Models" },
  community: { active: "trophy", inactive: "trophy-outline", label: "Community" },
  learn: { active: "book", inactive: "book-outline", label: "Learn" },
  profile: { active: "person", inactive: "person-outline", label: "Profile" },
};

function FloatingPillDock({ state, navigation }: BottomTabBarProps) {
  const dark = useIsDark();
  const insets = useSafeAreaInsets();
  const { dockMaxW } = useLayout();
  const [innerW, setInnerW] = useState(0);
  const count = state.routes.length;
  const tabW = innerW > 0 ? innerW / count : 0;

  const slideX = useRef(new Animated.Value(0)).current;
  const scales = useRef(state.routes.map((_, i) => new Animated.Value(i === state.index ? 1 : 0))).current;

  useEffect(() => {
    if (tabW > 0) {
      Animated.spring(slideX, {
        toValue: state.index * tabW,
        damping: 18,
        stiffness: 180,
        mass: 0.85,
        useNativeDriver: true,
      }).start();
    }
    scales.forEach((anim, i) => {
      Animated.spring(anim, {
        toValue: i === state.index ? 1 : 0,
        damping: 16,
        stiffness: 200,
        useNativeDriver: true,
      }).start();
    });
  }, [state.index, tabW, slideX, scales]);

  const activeCircleBg = dark ? "rgba(255,255,255,0.15)" : "rgba(20,20,24,0.08)";
  const activeCircleBorder = dark ? "rgba(255,255,255,0.26)" : "rgba(255,255,255,0.75)";
  const activeIconColor = dark ? "#F7D347" : "#141418";
  const inactiveIconColor = dark ? "rgba(255,255,255,0.72)" : "rgba(20,20,24,0.62)";

  return (
    <View
      pointerEvents="box-none"
      style={[st.wrap, { bottom: Math.max(insets.bottom, 12) }]}
    >
      <LiquidGlass
        style={[st.dock, { maxWidth: dockMaxW, width: "100%", alignSelf: "center" }]}
      >
        <View style={st.innerRow} onLayout={(e) => setInnerW(e.nativeEvent.layout.width)}>
          {/* Sliding circular active pill */}
          {tabW > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                st.sliderSlot,
                { width: tabW, transform: [{ translateX: slideX }] },
              ]}
            >
              <View
                style={[
                  st.circle,
                  {
                    width: Math.max(46, tabW - 10),
                    backgroundColor: activeCircleBg,
                    borderColor: activeCircleBorder,
                  },
                ]}
              />
            </Animated.View>
          )}

          {state.routes.map((route, i) => {
            const focused = state.index === i;
            const meta = TAB_ICONS[route.name] ?? { active: "ellipse", inactive: "ellipse-outline", label: route.name };
            const scale = scales[i].interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });

            const onPress = () => {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={meta.label}
                accessibilityState={{ selected: focused }}
                onPress={onPress}
                style={st.tab}
              >
                <Animated.View style={[st.iconCenter, { transform: [{ scale }] }]}>
                  <Ionicons
                    name={focused ? meta.active : meta.inactive}
                    size={21}
                    color={focused ? activeIconColor : inactiveIconColor}
                  />
                </Animated.View>
              </Pressable>
            );
          })}
        </View>
      </LiquidGlass>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs screenOptions={{ headerShown: false, lazy: true, freezeOnBlur: true }} tabBar={(props) => <FloatingPillDock {...props} />}>
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="shop" options={{ title: "Shop" }} />
        <Tabs.Screen name="models" options={{ title: "Models" }} />
        <Tabs.Screen name="community" options={{ title: "Community" }} />
        <Tabs.Screen name="learn" options={{ title: "Learn" }} />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
      <CartToast />
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 40,
  },
  dock: {
    height: 62,
    borderRadius: 34,
    paddingHorizontal: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 10,
  },
  innerRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  sliderSlot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  circle: {
    height: 46,
    borderRadius: 23,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tab: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  iconCenter: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
});
