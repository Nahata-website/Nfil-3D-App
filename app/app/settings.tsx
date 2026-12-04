import { View, Text, Pressable, StyleSheet, Switch, ScrollView } from "react-native";
import { useRouter, Stack } from "expo-router";
import { supabase } from "../lib/supabase";
import { useStore, toggleTheme } from "../lib/store";
import { useColors } from "../lib/theme";

export default function Settings() {
  const router = useRouter();
  const c = useColors();
  const dark = useStore((s) => s.theme === "dark");

  const Cell = ({ label, hint, onPress, right }: any) => (
    <Pressable style={[st.cell, { borderColor: c.sep }]} onPress={onPress}>
      <Text style={{ color: c.label, fontWeight: "500" }}>{label}</Text>
      {right ?? <Text style={{ color: c.label2 }}>{hint} ›</Text>}
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Settings", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
        <View>
          <Text style={[st.hd, { color: c.label2 }]}>APPEARANCE</Text>
          <View style={[st.group, { backgroundColor: c.card, borderColor: c.sep }]}>
            <Cell label="Dark mode" right={<Switch value={dark} onValueChange={toggleTheme} trackColor={{ true: "#34C759" }} />} />
          </View>
        </View>
        <View>
          <Text style={[st.hd, { color: c.label2 }]}>ACCOUNT</Text>
          <View style={[st.group, { backgroundColor: c.card, borderColor: c.sep }]}>
            <Cell label="Orders" hint="" onPress={() => router.push("/orders")} />
            <Cell label="Notifications" hint="" onPress={() => router.push("/notifications")} />
            <Cell label="Currency" hint="INR (₹)" />
          </View>
        </View>
        <Pressable style={[st.logout, { borderColor: c.sep }]} onPress={() => supabase.auth.signOut()}>
          <Text style={{ color: c.bad, fontWeight: "600" }}>Log out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
const st = StyleSheet.create({
  hd: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, marginBottom: 8 },
  group: { borderWidth: 1, borderRadius: 16, overflow: "hidden" },
  cell: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  logout: { borderWidth: 1, borderRadius: 14, alignItems: "center", paddingVertical: 15 },
});
