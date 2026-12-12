import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { supabase, inr } from "../lib/supabase";
import { useColors } from "../lib/theme";

type Order = { id: string; order_no: string; created_at: string; status: string; total: number; payment_mode: string };

export default function Orders() {
  const c = useColors();
  const router = useRouter();
  const { placed } = useLocalSearchParams<{ placed?: string }>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      // "My orders" = only this user's orders (admins can read all orders; they use the Admin Console for those).
      const { data: u } = await supabase.auth.getUser();
      const { data } = u.user
        ? await supabase.from("orders").select("id,order_no,created_at,status,total,payment_mode").eq("user_id", u.user.id).order("created_at", { ascending: false })
        : { data: [] as any[] };
      setOrders(data ?? []);
      setLoading(false);
    })();
  }, []);

  const badge = (s: string) =>
    s === "delivered" || s === "paid" || s === "cod_confirmed" ? c.good : s === "pending" ? "#9A6B00" : c.label2;

  if (loading) return <ActivityIndicator style={{ flex: 1 }} color={c.label} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Orders", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      {placed ? (
        <View style={[st.banner, { backgroundColor: "#E6F4EA" }]}>
          <Text style={{ color: "#1E6B34", fontWeight: "600" }}>Order placed ✓  ·  #{String(placed).slice(0, 8)}</Text>
        </View>
      ) : null}
      {orders.length === 0 ? (
        <View style={st.empty}><Text style={{ color: c.label2 }}>No orders yet</Text></View>
      ) : (
        <FlatList
          data={orders} keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          renderItem={({ item }) => (
            <Pressable style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]} onPress={() => router.push(`/order/${item.id}`)}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ color: c.label, fontWeight: "700" }}>{item.order_no ?? "#" + item.id.slice(0, 8)}</Text>
                <Text style={{ color: badge(item.status), fontWeight: "600", fontSize: 13 }}>
                  {item.status.replace(/_/g, " ")}
                </Text>
              </View>
              <Text style={{ color: c.label2, fontSize: 12, marginTop: 4 }}>
                {new Date(item.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {item.payment_mode.toUpperCase()}
              </Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 }}>
                <Text style={{ color: c.label, fontWeight: "700" }}>{inr(item.total)}</Text>
                <Ionicons name="chevron-forward" size={18} color={c.label2} />
              </View>
            </Pressable>
          )} />
      )}
    </View>
  );
}
const st = StyleSheet.create({
  banner: { margin: 16, marginBottom: 0, padding: 14, borderRadius: 12 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { borderWidth: 1, borderRadius: 16, padding: 14 },
});
