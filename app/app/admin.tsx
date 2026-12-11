import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { Stack } from "expo-router";
import Constants from "expo-constants";
import { supabase, inr } from "../lib/supabase";
import { useColors } from "../lib/theme";

type AdminOrder = {
  id: string;
  order_no: string;
  status: string;
  total: number;
  payment_mode: string;
  created_at: string;
  woo_order_id?: number | null;
};

const NEXT_STATUS: Record<string, string> = {
  pending: "paid",
  paid: "packed",
  cod_confirmed: "packed",
  packed: "shipped",
  shipped: "delivered",
};

export default function AdminScreen() {
  const c = useColors();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [syncing, setSyncing] = useState(false);

  const load = async () => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) {
      setAllowed(false);
      return;
    }
    const { data: prof } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.user.id)
      .maybeSingle();

    if (!prof?.is_admin) {
      setAllowed(false);
      return;
    }
    setAllowed(true);
    const { data } = await supabase
      .from("orders")
      .select("id,order_no,status,total,payment_mode,created_at,woo_order_id")
      .order("created_at", { ascending: false })
      .limit(50);
    setOrders((data as AdminOrder[]) ?? []);
  };

  useEffect(() => {
    void load();
  }, []);

  const advanceOrder = async (order: AdminOrder) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    const { error } = await supabase.from("orders").update({ status: next }).eq("id", order.id);
    if (error) {
      Alert.alert("Update failed", error.message);
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: next } : o)));
  };

  const triggerWooSync = async () => {
    setSyncing(true);
    try {
      const fnBase = (Constants.expoConfig?.extra?.supabaseUrl as string) + "/functions/v1";
      const { data: sess } = await supabase.auth.getSession();
      const res = await fetch(`${fnBase}/woo-sync`, {
        method: "POST",
        headers: { Authorization: `Bearer ${sess.session?.access_token ?? ""}` },
      });
      Alert.alert(res.ok ? "WooCommerce Sync Started" : "Sync Error", `Status: ${res.status}`);
    } catch (e: any) {
      Alert.alert("Sync Error", String(e?.message || e));
    } finally {
      setSyncing(false);
    }
  };

  if (allowed === null) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: "center" }}>
        <Stack.Screen options={{ headerShown: true, title: "Admin Console", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
        <ActivityIndicator color={c.label} />
      </View>
    );
  }

  if (!allowed) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <Stack.Screen options={{ headerShown: true, title: "Admin Console", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
        <Text style={{ color: c.label, fontSize: 17, fontWeight: "700" }}>Admin Access Required</Text>
        <Text style={{ color: c.label2, fontSize: 13, marginTop: 6, textAlign: "center" }}>
          Sign in with an admin account (`profiles.is_admin = true`) to manage orders and sync inventory.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Admin Console", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <View style={{ padding: 16, paddingBottom: 6, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ color: c.label, fontSize: 16, fontWeight: "800" }}>Orders ({orders.length})</Text>
        <Pressable onPress={triggerWooSync} style={[st.syncBtn, { backgroundColor: c.accent }]}>
          <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 12.5 }}>
            {syncing ? "Syncing..." : "Sync nfil3d.com"}
          </Text>
        </Pressable>
      </View>
      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => {
          const next = NEXT_STATUS[item.status];
          return (
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.label, fontWeight: "700" }}>{item.order_no}</Text>
                <Text style={{ color: c.good, fontWeight: "700", fontSize: 12.5, textTransform: "capitalize" }}>
                  {item.status.replace(/_/g, " ")}
                </Text>
              </View>
              <Text style={{ color: c.label2, fontSize: 12, marginTop: 3 }}>
                {inr(item.total)} · {item.payment_mode.toUpperCase()} {item.woo_order_id ? `· Woo #${item.woo_order_id}` : ""}
              </Text>
              {next && (
                <Pressable onPress={() => advanceOrder(item)} style={[st.actionBtn, { borderColor: c.accent }]}>
                  <Text style={{ color: c.accent, fontWeight: "700", fontSize: 12.5, textTransform: "capitalize" }}>
                    Mark as {next}
                  </Text>
                </Pressable>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  syncBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99 },
  card: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 4 },
  actionBtn: { marginTop: 8, alignSelf: "flex-start", borderWidth: 1, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 6 },
});
