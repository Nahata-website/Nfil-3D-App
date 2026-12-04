import { View, Text, FlatList, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { useColors } from "../lib/theme";

// Static sample feed for the demo; wire to a `notifications` table + push later.
const ITEMS = [
  { id: "1", title: "Price drop on Nylon", body: "Raven Black Nylon is now at its lowest price.", ago: "2d ago" },
  { id: "2", title: "Back in stock", body: "Premium PETG Clear Blue is available again.", ago: "4d ago" },
  { id: "3", title: "Order delivered", body: "Your N2 3D Printer was delivered.", ago: "1w ago" },
];

export default function Notifications() {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Notifications", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <FlatList
        data={ITEMS} keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        renderItem={({ item }) => (
          <View style={[st.row, { backgroundColor: c.card, borderColor: c.sep }]}>
            <View style={[st.dot, { backgroundColor: c.accent }]} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.label, fontWeight: "600" }}>{item.title}</Text>
              <Text style={{ color: c.label2, marginTop: 2, fontSize: 13 }}>{item.body}</Text>
              <Text style={{ color: c.label2, marginTop: 4, fontSize: 11, opacity: 0.7 }}>{item.ago}</Text>
            </View>
          </View>
        )} />
    </View>
  );
}
const st = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, borderWidth: 1, borderRadius: 16, padding: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
});
