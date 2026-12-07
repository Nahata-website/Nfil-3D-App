import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ScrollView, ActivityIndicator, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { useColors } from "../lib/theme";
import { useStore } from "../lib/store";
import { LOGIN } from "../components/banners";

export default function Login() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  // Keep the whole sign-in card on screen: the hero takes at most ~38% of the height.
  const heroH = Math.min(width / 0.92, Math.max(220, height * 0.38));
  const dark = useStore((s) => s.theme) === "dark";
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [showPhone, setShowPhone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function sendOtp() {
    if (phone.length < 10) return Alert.alert("Enter a valid mobile number");
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: "+91" + phone });
    setBusy(false);
    if (error) return Alert.alert("Error", error.message);
    setSent(true);
  }
  async function verify() {
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: "+91" + phone, token: otp, type: "sms" });
    setBusy(false);
    if (error) Alert.alert("Error", error.message);
  }
  async function oauth(provider: "google" | "apple") {
    const { error } = await supabase.auth.signInWithOAuth({ provider });
    if (error) Alert.alert(`${provider} sign-in`, "Enable this provider in Supabase Auth to use it.");
  }
  async function browseGuest() {
    // Already browsing as a guest (opened Sign in from Profile): just go back to the app.
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setBusy(true);
      const { error } = await supabase.auth.signInAnonymously();
      setBusy(false);
      if (error) return Alert.alert("Couldn’t start guest mode", error.message);
    }
    router.replace("/(tabs)");
  }

  const Social = ({ icon, label, bg, fg, border, onPress }: any) => (
    <Pressable onPress={onPress} style={[st.social, { backgroundColor: bg, borderColor: border, borderWidth: border ? 1 : 0 }]}>
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={{ color: fg, fontWeight: "600", fontSize: 15 }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: dark ? "#081529" : "#FCF7EF" }}>
      {/* hero */}
      <View style={{ position: "relative" }}>
        {/* Whole banner stays visible; a blurred copy fills the sides on wide/short screens. */}
        <View style={[st.hero, { height: heroH, overflow: "hidden" }]}>
          <Image source={dark ? LOGIN.dark : LOGIN.light} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} />
          <Image source={dark ? LOGIN.dark : LOGIN.light} style={StyleSheet.absoluteFill} contentFit="contain" />
        </View>
        <Pressable onPress={browseGuest} hitSlop={8} accessibilityRole="button" accessibilityLabel="Skip and browse as guest" style={[st.skip, { top: insets.top + 8 }]}>
          <Ionicons name="close" size={19} color="#fff" />
        </Pressable>
      </View>

      <View style={[st.strip, { backgroundColor: dark ? "#081529" : "#FCF7EF" }]}>
        <View style={st.dash} />
        <Text style={{ color: dark ? "#fff" : "#1A1A1A", fontWeight: "600", fontSize: 14, letterSpacing: 0.4 }}>Print Your Imagination</Text>
        <View style={st.dash} />
      </View>

      <ScrollView style={st.sheet} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 20, paddingBottom: insets.bottom + 18, gap: 10 }}>
        <Text style={st.h}>Sign in to NFIL3D</Text>

        {!showPhone ? (
          <>
            <Social icon="logo-google" label="Continue with Google" bg="#fff" fg="#1F1F1F" border="#DADCE0" onPress={() => oauth("google")} />
            <Social icon="logo-apple" label="Continue with Apple" bg="#000" fg="#fff" onPress={() => oauth("apple")} />
            <Social icon="phone-portrait-outline" label="Continue with Phone" bg="#F3F3F5" fg="#0C0C0E" onPress={() => setShowPhone(true)} />
            <View style={st.orRow}><View style={st.line} /><Text style={st.or}>or</Text><View style={st.line} /></View>
            <Pressable onPress={browseGuest}><Text style={st.guest}>Browse as guest</Text></Pressable>
          </>
        ) : (
          <>
            {!sent ? (
              <>
                <TextInput style={st.in} placeholder="Mobile number" placeholderTextColor="#9A9AA0" keyboardType="phone-pad" value={phone} onChangeText={setPhone} maxLength={10} />
                <Pressable style={st.btn} onPress={sendOtp} disabled={busy}>
                  {busy ? <ActivityIndicator color="#000" /> : <Text style={st.btnT}>Send OTP</Text>}
                </Pressable>
              </>
            ) : (
              <>
                <TextInput style={st.in} placeholder="Enter OTP" placeholderTextColor="#9A9AA0" keyboardType="number-pad" value={otp} onChangeText={setOtp} maxLength={6} />
                <Pressable style={st.btn} onPress={verify} disabled={busy}>
                  {busy ? <ActivityIndicator color="#000" /> : <Text style={st.btnT}>Verify &amp; continue</Text>}
                </Pressable>
              </>
            )}
            <Pressable onPress={() => { setShowPhone(false); setSent(false); }}><Text style={[st.guest, { color: "#6C6C70" }]}>← Other options</Text></Pressable>
          </>
        )}
        <Text style={st.terms}>By continuing you agree to the NFIL3D Terms and Privacy Policy. · v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { width: "100%" },
  skip: { position: "absolute", right: 14, width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(0,0,0,0.40)", alignItems: "center", justifyContent: "center" },
  strip: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 8 },
  dash: { width: 22, height: 2, backgroundColor: "#F5A623", borderRadius: 2 },
  sheet: { flex: 1, backgroundColor: "#fff", borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  h: { fontSize: 20, fontWeight: "700", color: "#0C0C0E", marginBottom: 4 },
  social: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 48, borderRadius: 13 },
  orRow: { flexDirection: "row", alignItems: "center", gap: 10, marginVertical: 2 },
  line: { flex: 1, height: 1, backgroundColor: "#ECECEF" },
  or: { color: "#9A9AA0", fontSize: 12 },
  guest: { color: "#E8821A", fontWeight: "700", fontSize: 14, textAlign: "center", textDecorationLine: "underline", paddingVertical: 4 },
  in: { borderWidth: 1, borderColor: "#E3E3E6", borderRadius: 13, padding: 15, fontSize: 16, color: "#0C0C0E" },
  btn: { backgroundColor: "#F7D347", borderRadius: 13, padding: 15, alignItems: "center" },
  btnT: { fontWeight: "800", fontSize: 16, color: "#000" },
  terms: { color: "#9A9AA0", fontSize: 11, textAlign: "center", lineHeight: 16, marginTop: 6 },
});
