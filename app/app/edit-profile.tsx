// Edit profile: photo and display name.
// The photo is stored on this device; the name also syncs to the account's
// profile row when the user is signed in.
import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { useColors } from "../lib/theme";
import { useStore, setProfile } from "../lib/store";

export default function EditProfile() {
  const c = useColors();
  const router = useRouter();
  const profile = useStore((s) => s.profile);
  const [name, setName] = useState(profile.name);
  const [photo, setPhoto] = useState<string | null>(profile.photo);
  const [account, setAccount] = useState<{ id: string; contact: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data.user;
      if (u && !u.is_anonymous) {
        setAccount({ id: u.id, contact: u.email ?? u.phone ?? "" });
        const md: any = u.user_metadata ?? {};
        if (!profile.name && (md.full_name || md.name)) setName(md.full_name ?? md.name);
      }
    });
  }, []);

  async function pickPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    setPhoto(a.base64 ? `data:${a.mimeType ?? "image/jpeg"};base64,${a.base64}` : a.uri);
  }

  async function save() {
    setBusy(true);
    setProfile({ name: name.trim(), photo });
    if (account) {
      const { error } = await supabase.from("profiles").upsert({ id: account.id, full_name: name.trim() });
      if (error) { setBusy(false); setNote("Saved on this device. Your name couldn't sync to your account."); return; }
    }
    setBusy(false);
    router.back();
  }

  const initial = (name || "?").trim().charAt(0).toUpperCase();

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Edit profile", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 22 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: "center", gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Change profile photo" onPress={pickPhoto}>
            {photo ? (
              <Image source={{ uri: photo }} style={st.avatar} contentFit="cover" />
            ) : (
              <View style={[st.avatar, { backgroundColor: c.fill }]}>
                {name ? <Text style={[st.initial, { color: c.label }]}>{initial}</Text> : <Ionicons name="person" size={44} color={c.label2} />}
              </View>
            )}
            <View style={[st.cam, { backgroundColor: c.label, borderColor: c.bg }]}>
              <Ionicons name="camera" size={16} color={c.bg} />
            </View>
          </Pressable>
          <View style={{ flexDirection: "row", gap: 18 }}>
            <Pressable onPress={pickPhoto}><Text style={{ color: c.label, fontWeight: "700" }}>{photo ? "Change photo" : "Add photo"}</Text></Pressable>
            {photo && <Pressable onPress={() => setPhoto(null)}><Text style={{ color: c.bad, fontWeight: "700" }}>Remove</Text></Pressable>}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[st.label, { color: c.label2 }]}>Name</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={c.label2}
            autoCapitalize="words" maxLength={40}
            style={[st.input, { color: c.label, backgroundColor: c.card, borderColor: c.sep }]} />
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[st.label, { color: c.label2 }]}>Account</Text>
          <View style={[st.input, { backgroundColor: c.card, borderColor: c.sep, justifyContent: "center" }]}>
            <Text style={{ color: account ? c.label : c.label2, fontSize: 16 }}>{account ? account.contact || "Signed in" : "Not signed in"}</Text>
          </View>
          {!account && (
            <Pressable onPress={() => router.push("/login")}>
              <Text style={{ color: c.label, fontWeight: "700", marginTop: 2 }}>Sign in to keep your profile across devices ›</Text>
            </Pressable>
          )}
        </View>

        {note ? <Text style={{ color: c.bad }}>{note}</Text> : null}

        <Pressable accessibilityRole="button" onPress={save} disabled={busy} style={[st.save, { backgroundColor: c.accent }]}>
          {busy ? <ActivityIndicator color="#111" /> : <Text style={{ color: "#111", fontWeight: "800", fontSize: 16 }}>Save</Text>}
        </Pressable>
        <Text style={{ color: c.label2, fontSize: 12, textAlign: "center" }}>Your photo is stored on this device.</Text>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  avatar: { width: 112, height: 112, borderRadius: 56, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  initial: { fontSize: 44, fontWeight: "800" },
  cam: { position: "absolute", right: 0, bottom: 0, width: 34, height: 34, borderRadius: 17, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 12, fontWeight: "700", letterSpacing: 0.4, textTransform: "uppercase" },
  input: { height: 50, borderWidth: StyleSheet.hairlineWidth, borderRadius: 13, paddingHorizontal: 14, fontSize: 16 },
  save: { height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
