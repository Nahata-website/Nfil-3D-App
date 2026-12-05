import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "../../lib/theme";

export default function TabsLayout() {
  const c = useColors();
  const icon = (name: any) => ({ color, size }: { color: string; size: number }) =>
    <Ionicons name={name} size={size} color={color} />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.label,
        tabBarInactiveTintColor: c.label2,
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.sep,
          height: 84,
          paddingTop: 6,
          paddingBottom: 26,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("home-outline") }} />
      <Tabs.Screen name="shop" options={{ title: "Shop", tabBarIcon: icon("bag-outline") }} />
      <Tabs.Screen name="models" options={{ title: "Models", tabBarIcon: icon("cube-outline") }} />
      <Tabs.Screen name="learn" options={{ title: "Learn", tabBarIcon: icon("book-outline") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: icon("person-outline") }} />
    </Tabs>
  );
}
