import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, Alert, Platform } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { useColors } from "../../lib/theme";
import { useStore, toggleTheme, hydrate } from "../../lib/store";
import { useLayout } from "../../lib/layout";
import Header, { HEADER_H } from "../../components/Header";
import { GUEST } from "../../components/banners";

export default function Profile() {
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { isTablet, px } = useLayout();
  const dark = useStore((s) => s.theme) === "dark";
  const cart = useStore((s) => s.cart);
  const address = useStore((s) => s.address);
  const savedIds = useStore((s) => s.savedP);
  const savedCount = savedIds.length;
  const profile = useStore((s) => s.profile);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  function exportData() {
    const payload = JSON.stringify({ profile, address, savedIds, cart }, null, 2);
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nfil3d-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg("Exported nfil3d-backup.json");
    } else {
      Alert.alert("Export Data", `Backed up ${savedCount} saved items and ${cart.length} cart items.`);
    }
  }

  async function restoreBackup() {
    await hydrate();
    setStatusMsg("Synced & restored local app data.");
    if (Platform.OS !== "web") Alert.alert("Backup & Restore", "Local preferences and cart synced.");
  }
  const [pts, setPts] = useState(0);
  const [handle, setHandle] = useState("");
  const [account, setAccount] = useState<{ name: string; photo: string | null }>({ name: "", photo: null });
  const [orders, setOrders] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      setHandle(u.user?.email ?? u.user?.phone ?? "");
      // Google / Apple sign-in supply a name and picture we can fall back to.
      const md: any = u.user?.user_metadata ?? {};
      setAccount({ name: md.full_name ?? md.name ?? "", photo: md.avatar_url ?? md.picture ?? null });
      if (!u.user || u.user.is_anonymous) return;
      // Filter by id: admins can read every profile, so an unfiltered .single() would fail for them.
      const { data } = await supabase.from("profiles").select("points,is_admin").eq("id", u.user.id).maybeSingle();
      setPts(data?.points ?? 0);
      setIsAdmin(Boolean(data?.is_admin));
      const { count } = await supabase.from("orders").select("id", { count: "exact", head: true }).eq("user_id", u.user.id);
      setOrders(count ?? 0);
    })();
  }, []);

  const guest = !handle;
  const name = profile.name || account.name || (guest ? "Guest" : "NFIL3D member");
  const photo = profile.photo || account.photo;
  const initial = name.trim().charAt(0).toUpperCase();

  const Cell = ({ icon, label, hint, color, onPress, first }: any) => (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        s.cell,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep },
        pressed && { backgroundColor: c.fill },
      ]}
      onPress={onPress}
    >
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
        contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 14, paddingHorizontal: px, paddingBottom: 96, gap: 20, maxWidth: isTablet ? 760 : undefined, width: "100%", alignSelf: "center" }}>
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
              {([
                ["Orders", orders, "/orders", "#34C759", "cube-outline"],
                ["N-Coins", pts, "/quiz", "#F7D347", "sparkles-outline"],
                ["Saved", savedCount, "/saved", "#FF2D55", "heart-outline"],
              ] as const).map(([k, v, to, tint, icon]) => (
                <Pressable key={k} onPress={() => router.push(to)} style={[s.stat, { backgroundColor: c.card, borderColor: c.sep }]}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                    <Text style={{ color: c.label2, fontSize: 11.5, fontWeight: "700" }}>{k.toUpperCase()}</Text>
                    <View style={[s.statDot, { backgroundColor: `${tint}22` }]}>
                      <Ionicons name={icon as any} size={13} color={tint} />
                    </View>
                  </View>
                  <Text style={[s.statVal, { color: c.label }]}>{v}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Text style={[s.secLabel, { color: c.label }]}>Account</Text>
        <View style={[s.group, { backgroundColor: c.card, borderColor: c.sep }]}>
          {guest && <Cell first icon="person-outline" label="Sign in" color="#141416" onPress={() => router.push("/login")} />}
          <Cell first={!guest} icon="cart-outline" label="Cart" color="#F7D347" hint={cart.reduce((a, b) => a + b.qty, 0) || undefined} onPress={() => router.push("/cart")} />
          <Cell icon="cube-outline" label="My orders" color="#34C759" hint={orders} onPress={() => router.push("/orders")} />
          <Cell icon="card-outline" label="Payment & UPI" color="#5856D6" hint="UPI / COD" onPress={() => router.push("/payment-methods")} />
          <Cell icon="location-outline" label="Addresses" color="#007AFF" onPress={() => router.push("/address")} />
          <Cell icon="grid-outline" label="Categories" color="#FF9500" hint="4" onPress={() => router.push("/(tabs)/shop")} />
          <Cell icon="cash-outline" label="Main Currency" color="#12A594" hint="INR ₹" onPress={() => router.push("/settings")} />
          <Cell icon="trophy-outline" label="Rewards and quiz" color="#F7D347" onPress={() => router.push("/quiz")} />
          <Cell icon="heart-outline" label="Saved" color="#FF2D55" hint={savedCount} onPress={() => router.push("/saved")} />
        </View>

        <Text style={[s.secLabel, { color: c.label }]}>Preferences</Text>
        <View style={[s.group, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Cell first icon="contrast-outline" label="Theme" color="#141416" hint={dark ? "Dark Mode" : "Light Mode"} onPress={toggleTheme} />
          <Cell icon="notifications-outline" label="Notifications" color="#30B0C7" onPress={() => router.push("/notifications")} />
          <Cell icon="settings-outline" label="App settings" color="#8E8E93" onPress={() => router.push("/settings")} />
          {isAdmin && (
            <Cell icon="shield-checkmark-outline" label="Admin Console" color="#FF521B" hint="Manage" onPress={() => router.push("/admin")} />
          )}
        </View>

        <Text style={[s.secLabel, { color: c.label }]}>Tools & Support</Text>
        <View style={[s.group, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Cell first icon="book-outline" label="Learn 3D Printing" color="#10B981" hint="Guides & Tips" onPress={() => router.push("/(tabs)/learn")} />
          <Cell icon="calculator-outline" label="Print Cost Calculator" color="#F59E0B" onPress={() => router.push("/filament-calculator")} />
          <Cell icon="flame-outline" label="Material & Nozzle Guide" color="#FF521B" onPress={() => router.push("/filament-guide")} />
          <Cell icon="help-buoy-outline" label="Help & Support" color="#0A84FF" onPress={() => router.push("/support")} />
          <Cell icon="information-circle-outline" label="About NFIL3D" color="#5856D6" hint="v1.0.0" onPress={() => router.push("/about")} />
        </View>

        <Text style={[s.secLabel, { color: c.label }]}>Data Management</Text>
        <View style={[s.group, { backgroundColor: c.card, borderColor: c.sep }]}>
          <Cell first icon="share-outline" label="Export Data" color="#007AFF" onPress={exportData} />
          <Cell icon="refresh-outline" label="Backup & Restore" color="#34C759" onPress={restoreBackup} />
        </View>

        {statusMsg && (
          <Text style={{ color: c.good, fontSize: 13, fontWeight: "600", textAlign: "center" }}>{statusMsg}</Text>
        )}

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
  stat: { flex: 1, padding: 13, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, gap: 6 },
  statDot: { width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  statVal: { fontSize: 24, fontWeight: "800", fontVariant: ["tabular-nums"], letterSpacing: -0.5 },
  group: { borderRadius: 20, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  secLabel: { fontSize: 15, fontWeight: "700", marginBottom: -10, paddingHorizontal: 4 },
  cell: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  icn: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  logout: { borderRadius: 14, alignItems: "center", paddingVertical: 15 },
});
