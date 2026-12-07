import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import { useStore } from "../../lib/store";
import Header, { HEADER_H } from "../../components/Header";
import { GUEST } from "../../components/banners";

export default function Profile() {
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const dark = useStore((s) => s.theme) === "dark";
  const savedCount = useStore((s) => s.savedP.length);
  const profile = useStore((s) => s.profile);
  const [pts, setPts] = useState(0);
  const [handle, setHandle] = useState("");
  const [account, setAccount] = useState<{ name: string; photo: string | null }>({ name: "", photo: null });
  const [orders, setOrders] = useState(0);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      setHandle(u.user?.email ?? u.user?.phone ?? "");
      // Google / Apple sign-in supply a name and picture we can fall back to.
      const md: any = u.user?.user_metadata ?? {};
      setAccount({ name: md.full_name ?? md.name ?? "", photo: md.avatar_url ?? md.picture ?? null });
      const { data } = await supabase.from("profiles").select("points").single();
      setPts(data?.points ?? 0);
      const { count } = await supabase.from("orders").select("id", { count: "exact", head: true });
      setOrders(count ?? 0);
    })();
  }, []);

  const guest = !handle;
  const name = profile.name || account.name || (guest ? "Guest" : "NFIL3D member");
  const photo = profile.photo || account.photo;
  const initial = name.trim().charAt(0).toUpperCase();

  const Cell = ({ icon, label, hint, color, onPress, first }: any) => (
    <Pressable style={[s.cell, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]} onPress={onPress}>
      <View style={[s.icn, { backgroundColor: color }]}><Ionicons name={icon} size={16} color="#fff" /></View>
      <Text style={{ color: c.label, flex: 1, fontSize: 16 }}>{label}</Text>
      {hint != null && <Text style={{ color: c.label2, marginRight: 6 }}>{hint}</Text>}
      <Ionicons name="chevron-forward" size={18} color={c.label2} />
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      <ScrollView showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 10, paddingHorizontal: 16, paddingBottom: 32, gap: 20 }}>
        <Text style={[s.title, { color: c.label }]}>Profile</Text>

        {/* User profile: photo, name and account, with a shortcut to edit */}
        <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={() => router.push("/edit-profile")}
          style={[s.userCard, { backgroundColor: c.card, borderColor: c.sep }]}>
          <View>
            {photo ? (
              <Image source={{ uri: photo }} style={s.avatar} contentFit="cover" transition={150} />
            ) : (
              <View style={[s.avatar, { backgroundColor: guest ? c.fill : c.accent }]}>
                {guest && !profile.name
                  ? <Ionicons name="person" size={28} color={c.label2} />
                  : <Text style={s.avatarT}>{initial}</Text>}
              </View>
            )}
            <View style={[s.cam, { backgroundColor: c.label, borderColor: c.card }]}>
              <Ionicons name="camera" size={11} color={c.bg} />
            </View>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text numberOfLines={1} style={{ color: c.label, fontSize: 19, fontWeight: "700" }}>{name}</Text>
            <Text numberOfLines={1} style={{ color: c.label2, fontSize: 13 }}>{guest ? "Browsing as a guest" : handle}</Text>
            <Text style={{ color: c.label, fontSize: 13, fontWeight: "600", marginTop: 2 }}>Edit profile ›</Text>
          </View>
        </Pressable>

        {guest ? (
          <Pressable onPress={() => router.push("/login")}>
            <Image source={dark ? GUEST.dark : GUEST.light} style={s.guest} contentFit="cover" transition={150} />
          </Pressable>
        ) : (
          <>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {[["Orders", orders], ["N-Coins", pts], ["Saved", savedCount]].map(([k, v]) => (
                <View key={k as string} style={[s.stat, { backgroundColor: c.card, borderColor: c.sep }]}>
                  <Text style={{ color: c.label, fontSize: 22, fontWeight: "800" }}>{v as number}</Text>
                  <Text style={{ color: c.label2, fontSize: 12 }}>{k}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={[s.group, { backgroundColor: c.card }]}>
          <Cell first icon="cart-outline" label="Cart" color="#F7D347" onPress={() => router.push("/cart")} />
          <Cell icon="cube-outline" label="My orders" color="#34C759" hint={orders} onPress={() => router.push("/orders")} />
          <Cell icon="location-outline" label="Addresses" color="#007AFF" onPress={() => router.push("/address")} />
          <Cell icon="trophy-outline" label="Rewards and quiz" color="#F7D347" onPress={() => router.push("/quiz")} />
          <Cell icon="heart-outline" label="Saved" color="#FF2D55" hint={savedCount} onPress={() => router.push("/(tabs)/shop")} />
        </View>

        <View style={[s.group, { backgroundColor: c.card }]}>
          <Cell first icon="settings-outline" label="App settings" color="#8E8E93" onPress={() => router.push("/settings")} />
          <Cell icon="notifications-outline" label="Notifications" color="#30B0C7" onPress={() => router.push("/notifications")} />
        </View>

        {!guest && (
          <Pressable style={[s.logout, { backgroundColor: c.card }]} onPress={() => supabase.auth.signOut()}>
            <Text style={{ color: c.bad, fontWeight: "600", fontSize: 16 }}>Sign out</Text>
          </Pressable>
        )}
        <Text style={{ color: c.label2, fontSize: 12, textAlign: "center" }}>NFIL3D app · v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  // Banners are 1700 × 800 with no frame; light and dark share the exact size.
  guest: { width: "100%", aspectRatio: 1700 / 800, borderRadius: 22, overflow: "hidden" },
  userCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  avatar: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  cam: { position: "absolute", right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  avatarT: { fontSize: 24, fontWeight: "900", color: "#111" },
  stat: { flex: 1, alignItems: "center", paddingVertical: 14, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  group: { borderRadius: 16, overflow: "hidden" },
  cell: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  icn: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  logout: { borderRadius: 14, alignItems: "center", paddingVertical: 15 },
});
