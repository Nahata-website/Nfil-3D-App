import { useEffect, useState } from "react";
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Stack, useRouter } from "expo-router";
import { useColors } from "../lib/theme";
import { supabase } from "../lib/supabase";

type Notif = {
  id: string;
  title: string;
  body: string;
  read?: boolean;
  order_id?: string | null;
  created_at?: string;
  ago?: string;
};

const FALLBACK_ITEMS: Notif[] = [
  { id: "1", title: "Price drop on Nylon", body: "Raven Black Nylon is now at its lowest price.", ago: "2d ago", read: true },
  { id: "2", title: "Back in stock", body: "Premium PETG Clear Blue is available again.", ago: "4d ago", read: true },
  { id: "3", title: "Order updates enabled", body: "Sign in to receive live order tracking & shipping alerts.", ago: "Now", read: false },
];

function timeAgo(iso?: string) {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function Notifications() {
  const c = useColors();
  const router = useRouter();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    (async () => {
      try {
        const { data: sess } = await supabase.auth.getUser();
        if (!sess.user) {
          setItems(FALLBACK_ITEMS);
          setLoading(false);
          return;
        }
        const { data, error } = await supabase
          .from("notifications")
          .select("id,title,body,read,order_id,created_at")
          .order("created_at", { ascending: false })
          .limit(40);
        if (error || !data || data.length === 0) {
          setItems(FALLBACK_ITEMS);
        } else {
          setItems(data);
        }

        channel = supabase
          .channel(`notifs:${sess.user.id}`)
          .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${sess.user.id}` },
            (payload) => {
              setItems((prev) => [payload.new as Notif, ...prev.filter((x) => x.id !== "1" && x.id !== "2" && x.id !== "3")]);
            }
          )
          .subscribe();
      } catch {
        setItems(FALLBACK_ITEMS);
      } finally {
        setLoading(false);
      }
    })();

    return () => {
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  const handlePress = async (item: Notif) => {
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
    if (item.created_at) {
      void supabase.from("notifications").update({ read: true }).eq("id", item.id);
    }
    if (item.order_id) {
      router.push(`/order/${item.order_id}` as any);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Notifications", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color={c.label} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handlePress(item)}
              style={({ pressed }) => [
                st.row,
                { backgroundColor: c.card, borderColor: c.sep },
                pressed && { opacity: 0.85 },
              ]}
            >
              <View style={[st.dot, { backgroundColor: item.read ? c.sep : c.accent }]} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.label, fontWeight: "700" }}>{item.title}</Text>
                <Text style={{ color: c.label2, marginTop: 2, fontSize: 13 }}>{item.body}</Text>
                <Text style={{ color: c.label2, marginTop: 4, fontSize: 11, opacity: 0.7 }}>
                  {item.ago || timeAgo(item.created_at)}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, borderWidth: 1, borderRadius: 16, padding: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
});
