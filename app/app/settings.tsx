// App settings: account, appearance, notifications, shopping, storage, legal & support.
import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, Switch, ScrollView, Linking, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter, Stack } from "expo-router";
import { supabase } from "../lib/supabase";
import { useStore, toggleTheme, setFollowSystem, setPref, clearCart, clearSaved } from "../lib/store";
import { useColors } from "../lib/theme";
import LiquidGlass from "../components/LiquidGlass";

const SITE = "https://nfil3d.com";
const CURRENCY_KEY = "nfil3d_pref_currency_v1";
const LANG_KEY = "nfil3d_pref_lang_v1";

const CURRENCIES = ["INR (₹)", "USD ($)", "EUR (€)"];
const LANGUAGES = ["English", "हिन्दी (Hindi)"];

type LegalDoc = { title: string; url: string; body: string[] };

const LEGAL_DOCS: Record<string, LegalDoc> = {
  terms: {
    title: "Terms & Conditions",
    url: `${SITE}/terms-and-conditions/`,
    body: [
      "Welcome to NFIL3D (nfil3d.com). By placing an order or participating in NFIL3D challenges through this app, you agree to these terms.",
      "All product prices are listed excluding GST unless specified at Checkout (18% GST applies as per Indian tax law).",
      "NFIL3D reserves the right to verify order IDs, spool labels, and eligibility for promotional challenges and rewards.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    url: `${SITE}/privacy-policy/`,
    body: [
      "We collect only the information needed to fulfill orders, save your cart/preferences, and verify challenge entries (name, delivery address, phone, email, and order history).",
      "Payment transactions are processed via secure gateways. NFIL3D never sells your personal data to third parties.",
      "You can request account or data deletion anytime from Profile -> Data Management or by contacting support@nfil3d.com.",
    ],
  },
  shipping: {
    title: "Shipping Policy",
    url: `${SITE}/shipping-policy/`,
    body: [
      "Standard delivery across India takes 2–3 business days (Free). Express next-day delivery is available in select metro cities for ₹99.",
      "Orders placed before 2:00 PM IST on working days are dispatched the same day with live tracking in My Orders.",
    ],
  },
  returns: {
    title: "Returns & Refunds",
    url: `${SITE}/return-refund-policy/`,
    body: [
      "Sealed filament spools and unused 3D printers/pens are eligible for a 7-day return or replacement if damaged in transit or defective.",
      "Refunds are processed back to the original payment method within 5–7 business days after inspection.",
    ],
  },
  challenge: {
    title: "Challenge Rules (#NFil3DPIC2026)",
    url: `${SITE}`,
    body: [
      "Entries must be printed using genuine N-Fil3D filament with the spool visible in the Instagram post and a valid Order ID at registration.",
      "Scoring is 50% Expert Panel + 50% Audience Likes on a 10-point rank scale. Group entries pay prizes once to the named team lead.",
      "TDS applies on the ₹1,00,000 Grand Prize as per Indian Income Tax rules. This contest is not sponsored or endorsed by Instagram.",
    ],
  },
};

export default function Settings() {
  const router = useRouter();
  const c = useColors();
  const dark = useStore((s) => s.theme === "dark");
  const prefs = useStore((s) => s.prefs);
  const cartItems = useStore((s) => s.cart.length);
  const savedItems = useStore((s) => s.savedP.length);
  const [signedIn, setSignedIn] = useState(false);
  const [armed, setArmed] = useState<"" | "cart" | "saved">("");

  const [currency, setCurrency] = useState("INR (₹)");
  const [language, setLanguage] = useState("English");
  const [picker, setPicker] = useState<"" | "currency" | "language">("");
  const [legalKey, setLegalKey] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setSignedIn(!!data.user && !data.user.is_anonymous));
    AsyncStorage.getItem(CURRENCY_KEY).then((v) => v && setCurrency(v)).catch(() => {});
    AsyncStorage.getItem(LANG_KEY).then((v) => v && setLanguage(v)).catch(() => {});
  }, []);

  const chooseCurrency = (val: string) => {
    setCurrency(val);
    setPicker("");
    AsyncStorage.setItem(CURRENCY_KEY, val).catch(() => {});
  };

  const chooseLanguage = (val: string) => {
    setLanguage(val);
    setPicker("");
    AsyncStorage.setItem(LANG_KEY, val).catch(() => {});
  };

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

  const activeLegal = legalKey ? LEGAL_DOCS[legalKey] : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "App settings", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <Section title="ACCOUNT">
          <Row icon="person-circle-outline" color="#0A84FF" label="Edit profile" onPress={() => router.push("/edit-profile")} />
          <Row icon="location-outline" color="#30B0C7" label="Delivery address" onPress={() => router.push("/address")} />
          <Row icon="card-outline" color="#5856D6" label="Payment & UPI" onPress={() => router.push("/payment-methods")} />
          <Row icon="heart-outline" color="#FF2D55" label="Saved items" hint={`${savedItems}`} onPress={() => router.push("/saved")} />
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
          <Row icon="cash-outline" color="#34C759" label="Currency" hint={currency} onPress={() => setPicker("currency")} />
          <Row last icon="language-outline" color="#0A84FF" label="Language" hint={language} onPress={() => setPicker("language")} />
        </Section>

        <Section title="STORAGE">
          <Row icon="cart-outline" color="#FF9500" label={armed === "cart" ? "Tap again to empty cart" : "Empty cart"}
            hint={`${cartItems} item${cartItems === 1 ? "" : "s"}`} onPress={() => clear("cart")} />
          <Row last icon="heart-outline" color="#FF2D55" label={armed === "saved" ? "Tap again to clear saved" : "Clear saved items"}
            hint={`${savedItems}`} onPress={() => clear("saved")} />
        </Section>

        <Section title="LEGAL & POLICIES">
          <Row icon="document-text-outline" color="#5856D6" label="Terms & conditions" onPress={() => setLegalKey("terms")} />
          <Row icon="lock-closed-outline" color="#8E8E93" label="Privacy policy" onPress={() => setLegalKey("privacy")} />
          <Row icon="car-outline" color="#30B0C7" label="Shipping policy" onPress={() => setLegalKey("shipping")} />
          <Row icon="return-down-back-outline" color="#FF9500" label="Returns and refunds" onPress={() => setLegalKey("returns")} />
          <Row last icon="trophy-outline" color="#FF521B" label="Challenge rules (#NFil3DPIC2026)" onPress={() => setLegalKey("challenge")} />
        </Section>

        <Section title="TOOLS & SUPPORT">
          <Row icon="calculator-outline" color="#F59E0B" label="Print cost calculator" onPress={() => router.push("/filament-calculator")} />
          <Row icon="flame-outline" color="#FF521B" label="Material & nozzle guide" onPress={() => router.push("/filament-guide")} />
          <Row icon="help-buoy-outline" color="#0A84FF" label="Help and support" onPress={() => router.push("/support")} />
          <Row last icon="information-circle-outline" color="#8E8E93" label="About & app version" hint="1.0.0" onPress={() => router.push("/about")} />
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

      {/* Currency / Language Picker Modal */}
      <Modal visible={picker !== ""} transparent animationType="fade" onRequestClose={() => setPicker("")}>
        <Pressable style={st.backdrop} onPress={() => setPicker("")}>
          <LiquidGlass style={st.modalCard}>
            <Text style={{ color: c.label, fontSize: 17, fontWeight: "800" }}>
              {picker === "currency" ? "Select Currency" : "Select Language"}
            </Text>
            {(picker === "currency" ? CURRENCIES : LANGUAGES).map((opt) => {
              const selected = picker === "currency" ? currency === opt : language === opt;
              return (
                <Pressable
                  key={opt}
                  onPress={() => (picker === "currency" ? chooseCurrency(opt) : chooseLanguage(opt))}
                  style={[st.optRow, { borderColor: c.sep, backgroundColor: selected ? "rgba(247,211,71,0.16)" : "transparent" }]}
                >
                  <Text style={{ color: c.label, fontSize: 15, fontWeight: selected ? "700" : "500" }}>{opt}</Text>
                  {selected && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
                </Pressable>
              );
            })}
          </LiquidGlass>
        </Pressable>
      </Modal>

      {/* In-app Legal & Policies Modal */}
      <Modal visible={!!activeLegal} transparent animationType="slide" onRequestClose={() => setLegalKey(null)}>
        <View style={st.backdrop}>
          {activeLegal && (
            <LiquidGlass style={st.modalCard}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <Text style={{ color: c.label, fontSize: 18, fontWeight: "800", flex: 1 }}>{activeLegal.title}</Text>
                <Pressable onPress={() => setLegalKey(null)} hitSlop={10}>
                  <Ionicons name="close-circle" size={26} color={c.label2} />
                </Pressable>
              </View>
              <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ gap: 10 }}>
                {activeLegal.body.map((p, idx) => (
                  <Text key={idx} style={{ color: c.label2, fontSize: 13.5, lineHeight: 20 }}>
                    {p}
                  </Text>
                ))}
              </ScrollView>
              <Pressable style={st.webBtn} onPress={() => Linking.openURL(activeLegal.url)}>
                <Text style={st.webBtnT}>View Full Policy on nfil3d.com →</Text>
              </Pressable>
            </LiquidGlass>
          )}
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  hd: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, paddingHorizontal: 4 },
  group: { borderRadius: 16, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, minHeight: 50 },
  icn: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  btn: { borderRadius: 14, alignItems: "center", paddingVertical: 15 },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
    padding: 14,
  },
  modalCard: { borderRadius: 20, padding: 18, gap: 12, width: "100%", maxWidth: 520, alignSelf: "center" },
  optRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  webBtn: {
    backgroundColor: "#F7D347",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 4,
  },
  webBtnT: { color: "#141418", fontSize: 13.5, fontWeight: "800" },
});
