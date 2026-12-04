import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { supabase, inr } from "../../lib/supabase";
import { useColors } from "../../lib/theme";

export default function Profile() {
  const router = useRouter();
  const c = useColors();
  const [pts, setPts] = useState(0);
  const [email, setEmail] = useState("");

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      setEmail(u.user?.email ?? u.user?.phone ?? "");
      const { data } = await supabase.from("profiles").select("points").single();
      setPts(data?.points ?? 0);
    })();
  }, []);

  const Cell = ({ label, onPress }: any) => (
    <Pressable style={[s.cell, { borderColor: c.sep }]} onPress={onPress}>
      <Text style={{ color: c.label, fontWeight: "500" }}>{label}</Text>
      <Text style={{ color: c.label2 }}>›</Text>
    </Pressable>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, paddingTop: 56 }}>
      <Text style={[s.title, { color: c.label }]}>Profile</Text>
      {!!email && <Text style={{ color: c.label2, marginTop: 4 }}>{email}</Text>}

      <View style={[s.coins, { backgroundColor: c.card, borderColor: c.sep }]}>
        <Text style={{ color: c.label2 }}>N-Coins</Text>
        <Text style={{ color: c.label, fontSize: 26, fontWeight: "800" }}>{pts}</Text>
      </View>

      <View style={[s.group, { backgroundColor: c.card, borderColor: c.sep }]}>
        <Cell label="My orders" onPress={() => router.push("/orders")} />
        <Cell label="Notifications" onPress={() => router.push("/notifications")} />
        <Cell label="Cart" onPress={() => router.push("/cart")} />
        <Cell label="Settings" onPress={() => router.push("/settings")} />
      </View>

      <Pressable style={[s.logout, { borderColor: c.sep }]} onPress={() => supabase.auth.signOut()}>
        <Text style={{ color: c.bad, fontWeight: "600" }}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  title: { fontSize: 28, fontWeight: "800" },
  coins: { borderWidth: 1, borderRadius: 16, padding: 16, marginTop: 20 },
  group: { borderWidth: 1, borderRadius: 16, overflow: "hidden", marginTop: 20 },
  cell: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  logout: { borderWidth: 1, borderRadius: 14, alignItems: "center", paddingVertical: 15, marginTop: 24 },
});
