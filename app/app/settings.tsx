// App settings: account, appearance, notifications, shopping, storage, support.
import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, Switch, ScrollView, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, Stack } from "expo-router";
import { supabase } from "../lib/supabase";
import { useStore, toggleTheme, setFollowSystem, setPref, clearCart, clearSaved } from "../lib/store";
import { useColors } from "../lib/theme";

const SITE = "https://nfil3d.com";

export default function Settings() {
  const router = useRouter();
  const c = useColors();
  const dark = useStore((s) => s.theme === "dark");
  const prefs = useStore((s) => s.prefs);
  const cartItems = useStore((s) => s.cart.length);
  const savedItems = useStore((s) => s.savedP.length);
  const [signedIn, setSignedIn] = useState(false);
  const [armed, setArmed] = useState<"" | "cart" | "saved">("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user && !data.user.is_anonymous));
  }, []);

  // Two taps to clear: the first arms the row, the second clears it.
  const clear = (what: "cart" | "saved") => {
    if (armed !== what) return setArmed(what);
    what === "cart" ? clearCart() : clearSaved();
    setArmed("");
  };

  const Row = ({ icon, color, label, hint, onPress, right, last }: any) => (
    <Pressable disabled={!onPress} onPress={onPress}
      style={[st.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.sep }]}>
      <View style={[st.icn, { backgroundColor: color }]}><Ionicons name={icon} size={15} color="#fff" /></View>
      <Text style={{ color: c.label, fontSize: 15, flex: 1 }}>{label}</Text>
      {right ?? (
        <>
          {hint ? <Text style={{ color: c.label2, fontSize: 14 }}>{hint}</Text> : null}
          {onPress ? <Ionicons name="chevron-forward" size={17} color={c.label2} /> : null}
        </>
      )}
    </Pressable>
  );
  const Toggle = ({ value, onChange, disabled }: any) => (
    <Switch value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: "#34C759" }} thumbColor="#fff" />
  );
  const Section = ({ title, children }: any) => (
    <View style={{ gap: 8 }}>
      <Text style={[st.hd, { color: c.label2 }]}>{title}</Text>
      <View style={[st.group, { backgroundColor: c.card }]}>{children}</View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "App settings", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 40 }}>
        <Section title="ACCOUNT">
          <Row icon="person-circle-outline" color="#0A84FF" label="Edit profile" onPress={() => router.push("/edit-profile")} />
          <Row icon="location-outline" color="#30B0C7" label="Delivery address" onPress={() => router.push("/address")} />
          <Row last icon="cube-outline" color="#34C759" label="My orders" onPress={() => router.push(signedIn ? "/orders" : "/login")} />
        </Section>

        <Section title="APPEARANCE">
          <Row icon="phone-portrait-outline" color="#8E8E93" label="Match phone appearance"
            right={<Toggle value={prefs.followSystem} onChange={setFollowSystem} />} />
          <Row last icon="moon-outline" color="#5856D6" label="Dark mode"
            right={<Toggle value={dark} onChange={toggleTheme} disabled={prefs.followSystem} />} />
        </Section>

        <Section title="NOTIFICATIONS">
          <Row icon="receipt-outline" color="#34C759" label="Order updates"
            right={<Toggle value={prefs.orderUpdates} onChange={(v: boolean) => setPref("orderUpdates", v)} />} />
          <Row icon="pricetag-outline" color="#FF9500" label="Offers and deals"
            right={<Toggle value={prefs.offers} onChange={(v: boolean) => setPref("offers", v)} />} />
          <Row last icon="cube-outline" color="#AF52DE" label="New models"
            right={<Toggle value={prefs.newModels} onChange={(v: boolean) => setPref("newModels", v)} />} />
        </Section>

        <Section title="SHOPPING">
          <Row icon="cash-outline" color="#34C759" label="Currency" hint="INR (₹)" />
          <Row last icon="language-outline" color="#0A84FF" label="Language" hint="English" />
        </Section>

        <Section title="STORAGE">
          <Row icon="cart-outline" color="#FF9500" label={armed === "cart" ? "Tap again to empty cart" : "Empty cart"}
            hint={`${cartItems} item${cartItems === 1 ? "" : "s"}`} onPress={() => clear("cart")} />
          <Row last icon="heart-outline" color="#FF2D55" label={armed === "saved" ? "Tap again to clear saved" : "Clear saved items"}
            hint={`${savedItems}`} onPress={() => clear("saved")} />
        </Section>

        <Section title="SUPPORT">
          <Row icon="help-buoy-outline" color="#0A84FF" label="Help and support" onPress={() => Linking.openURL(`${SITE}/support-2/`)} />
          <Row icon="car-outline" color="#30B0C7" label="Shipping policy" onPress={() => Linking.openURL(`${SITE}/shipping-policy/`)} />
          <Row icon="return-down-back-outline" color="#FF9500" label="Returns and refunds" onPress={() => Linking.openURL(`${SITE}/return-refund-policy/`)} />
          <Row last icon="lock-closed-outline" color="#8E8E93" label="Privacy policy" onPress={() => Linking.openURL(`${SITE}/privacy-policy/`)} />
        </Section>

        <Section title="ABOUT">
          <Row last icon="information-circle-outline" color="#8E8E93" label="App version" hint="1.0.0" />
        </Section>

        {signedIn ? (
          <Pressable style={[st.btn, { backgroundColor: c.card }]} onPress={() => supabase.auth.signOut()}>
            <Text style={{ color: c.bad, fontWeight: "600", fontSize: 16 }}>Sign out</Text>
          </Pressable>
        ) : (
          <Pressable style={[st.btn, { backgroundColor: c.card }]} onPress={() => router.push("/login")}>
            <Text style={{ color: c.label, fontWeight: "700", fontSize: 16 }}>Sign in</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  hd: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, paddingHorizontal: 4 },
  group: { borderRadius: 16, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, minHeight: 50 },
  icn: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  btn: { borderRadius: 14, alignItems: "center", paddingVertical: 15 },
});
