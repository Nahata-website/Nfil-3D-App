// Reusable 6-tab FloatingPillDock for non-tab routes like /quiz.
import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsDark } from "../lib/theme";
import { useLayout } from "../lib/layout";

const ITEMS = [
  { key: "index", route: "/(tabs)", active: "home", inactive: "home-outline", label: "Home" },
  { key: "shop", route: "/(tabs)/shop", active: "grid", inactive: "grid-outline", label: "Shop" },
  { key: "models", route: "/(tabs)/models", active: "cube", inactive: "cube-outline", label: "Models" },
  { key: "community", route: "/(tabs)/community", active: "trophy", inactive: "trophy-outline", label: "Community" },
  { key: "learn", route: "/(tabs)/learn", active: "book", inactive: "book-outline", label: "Learn" },
  { key: "profile", route: "/(tabs)/profile", active: "person", inactive: "person-outline", label: "Profile" },
] as const;

export default function BottomNav({ active = "learn" }: { active?: string }) {
  const dark = useIsDark();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { dockMaxW } = useLayout();

  const dockBg = dark ? "#1A1A20" : "#FFFFFF";
  const dockBorder = dark ? "#2C2C34" : "#E5E5EA";
  const activeCircleBg = dark ? "#F7D347" : "#141418";
  const activeIconColor = dark ? "#141418" : "#F7D347";
  const inactiveIconColor = dark ? "#E5E5EA" : "#141418";

  return (
    <View pointerEvents="box-none" style={[st.wrap, { bottom: Math.max(insets.bottom, 12) }]}>
      <View
        style={[
          st.dock,
          { maxWidth: dockMaxW, backgroundColor: dockBg, borderWidth: StyleSheet.hairlineWidth, borderColor: dockBorder },
        ]}
      >
        <View style={st.innerRow}>
          {ITEMS.map((item) => {
            const focused = active === item.key;
            return (
              <Pressable
                key={item.key}
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: focused }}
                onPress={() => router.replace(item.route as any)}
                style={st.tab}
              >
                <View style={[st.circle, focused && { backgroundColor: activeCircleBg }]}>
                  <Ionicons
                    name={(focused ? item.active : item.inactive) as any}
                    size={21}
                    color={focused ? activeIconColor : inactiveIconColor}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16, alignItems: "center", zIndex: 40 },
  dock: {
    width: "100%",
    maxWidth: 390,
    height: 62,
    borderRadius: 999,
    paddingHorizontal: 8,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  innerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", height: 48 },
  circle: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
});
