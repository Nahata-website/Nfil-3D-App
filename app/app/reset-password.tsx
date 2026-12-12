// Set a new password after opening the "Reset password" email link.
// On web, supabase-js reads the recovery session from the link (detectSessionInUrl),
// so the user arrives here already signed in to their own account.
import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { Stack, useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { useColors } from "../lib/theme";

export default function ResetPassword() {
  const c = useColors();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  useEffect(() => {
    const check = () =>
      supabase.auth.getUser().then(({ data }) => {
        const u = data.user;
        setEmail(u && !u.is_anonymous ? u.email ?? "" : null);
      });
    check();
    const { data: sub } = supabase.auth.onAuthStateChange(() => check());
    return () => sub.subscription.unsubscribe();
  }, []);

  async function save() {
    if (pw.length < 6) return setMsg({ text: "Use at least 6 characters." });
    if (pw !== pw2) return setMsg({ text: "The two passwords don't match." });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg({ text: error.message });
    setMsg({ text: "Password updated. You're signed in.", ok: true });
    setTimeout(() => router.replace("/(tabs)"), 900);
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Set new password", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <View style={{ padding: 20, gap: 14, maxWidth: 480, width: "100%", alignSelf: "center" }}>
        {email === null ? (
          <Text style={{ color: c.label2, fontSize: 15, lineHeight: 21 }}>
            This reset link has expired or was already used. Go back to Login, enter your email and tap
            "Forgot password?" to get a new link.
          </Text>
        ) : (
          <>
            <Text style={{ color: c.label2, fontSize: 15 }}>Choose a new password for {email}.</Text>
            <TextInput value={pw} onChangeText={setPw} secureTextEntry placeholder="New password" placeholderTextColor={c.label2}
              autoComplete="new-password" style={[st.input, { color: c.label, backgroundColor: c.card, borderColor: c.sep }]} />
            <TextInput value={pw2} onChangeText={setPw2} secureTextEntry placeholder="Confirm new password" placeholderTextColor={c.label2}
              autoComplete="new-password" style={[st.input, { color: c.label, backgroundColor: c.card, borderColor: c.sep }]} />
            {msg && <Text style={{ color: msg.ok ? c.good : c.bad, fontSize: 14 }}>{msg.text}</Text>}
            <Pressable accessibilityRole="button" onPress={save} disabled={busy} style={[st.btn, { backgroundColor: c.accent }]}>
              {busy ? <ActivityIndicator color={c.accentFg} /> : <Text style={{ color: c.accentFg, fontWeight: "700", fontSize: 16 }}>Save password</Text>}
            </Pressable>
          </>
        )}
        <Pressable onPress={() => router.replace("/login")}>
          <Text style={{ color: c.label, fontWeight: "600", textAlign: "center", marginTop: 8 }}>Back to Login</Text>
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  input: { height: 50, borderWidth: StyleSheet.hairlineWidth, borderRadius: 13, paddingHorizontal: 14, fontSize: 16 },
  btn: { height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
