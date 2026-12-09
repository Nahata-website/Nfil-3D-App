import { useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, StyleSheet, Linking } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { useColors } from "../lib/theme";

const FAQS = [
  {
    q: "How fast is filament & printer delivery?",
    a: "Standard pan-India delivery takes 2–3 business days (Free). Orders placed before 2:00 PM IST ship the same working day.",
  },
  {
    q: "How do I get a GST invoice for my order?",
    a: "Enter your company name and GSTIN in Delivery Address or Checkout notes. Your tax invoice is generated automatically on dispatch.",
  },
  {
    q: "What temperature should I print NFIL3D HS PLA+ at?",
    a: "Recommended nozzle: 205–220°C, heated bed: 55–65°C, cooling fan: 100% after layer 2. Store spools in a dry bag below 40% RH.",
  },
  {
    q: "How do I enter the #NFil3DPIC2026 Print India Challenge?",
    a: "Print with genuine NFIL3D filament, post a reel/photo on Instagram with the spool visible and #NFil3DPIC2026, then submit your Order ID in the Community tab.",
  },
  {
    q: "What is the return & replacement policy?",
    a: "Sealed spools and unused hardware are covered by a 7-day replacement/return window for transit damage or manufacturing defects.",
  },
];

export default function SupportScreen() {
  const c = useColors();
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  const filtered = FAQS.filter(
    (f) => !query.trim() || (f.q + " " + f.a).toLowerCase().includes(query.trim().toLowerCase())
  );

  const submitTicket = () => {
    if (!subject.trim() || !message.trim()) return;
    setSent(true);
    setSubject("");
    setMessage("");
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Help & Support", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Pressable
            onPress={() => Linking.openURL("mailto:support@nfil3d.com")}
            style={[st.quickCard, { backgroundColor: c.card, borderColor: c.sep }]}
          >
            <View style={[st.qIcon, { backgroundColor: "#0A84FF" }]}>
              <Ionicons name="mail-outline" size={18} color="#fff" />
            </View>
            <Text style={{ color: c.label, fontSize: 14, fontWeight: "700" }}>Email Us</Text>
            <Text style={{ color: c.label2, fontSize: 12 }}>support@nfil3d.com</Text>
          </Pressable>
          <Pressable
            onPress={() => Linking.openURL("https://nfil3d.com/support-2/")}
            style={[st.quickCard, { backgroundColor: c.card, borderColor: c.sep }]}
          >
            <View style={[st.qIcon, { backgroundColor: "#10B981" }]}>
              <Ionicons name="globe-outline" size={18} color="#fff" />
            </View>
            <Text style={{ color: c.label, fontSize: 14, fontWeight: "700" }}>Help Portal</Text>
            <Text style={{ color: c.label2, fontSize: 12 }}>nfil3d.com/support-2</Text>
          </Pressable>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[st.hd, { color: c.label2 }]}>FREQUENTLY ASKED QUESTIONS</Text>
          <View style={[st.search, { backgroundColor: c.fill }]}>
            <Ionicons name="search" size={17} color={c.label2} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search shipping, GST, printing temps..."
              placeholderTextColor={c.label2}
              style={{ flex: 1, color: c.label, fontSize: 14 }}
            />
          </View>
          <View style={[st.group, { backgroundColor: c.card, borderColor: c.sep }]}>
            {filtered.map((f, idx) => {
              const open = openIdx === idx;
              return (
                <Pressable
                  key={f.q}
                  onPress={() => setOpenIdx(open ? null : idx)}
                  style={[st.faqRow, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <Text style={{ color: c.label, fontSize: 14, fontWeight: "700", flex: 1 }}>{f.q}</Text>
                    <Ionicons name={open ? "chevron-up" : "chevron-down"} size={17} color={c.label2} />
                  </View>
                  {open && <Text style={{ color: c.label2, fontSize: 13, lineHeight: 19, marginTop: 8 }}>{f.a}</Text>}
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[st.hd, { color: c.label2 }]}>SEND A SUPPORT MESSAGE</Text>
          <View style={[st.form, { backgroundColor: c.card, borderColor: c.sep }]}>
            <TextInput
              value={subject}
              onChangeText={(v) => { setSubject(v); setSent(false); }}
              placeholder="Subject or Order ID"
              placeholderTextColor={c.label2}
              style={[st.field, { color: c.label, borderColor: c.sep }]}
            />
            <TextInput
              value={message}
              onChangeText={(v) => { setMessage(v); setSent(false); }}
              placeholder="Describe how we can help..."
              placeholderTextColor={c.label2}
              multiline
              numberOfLines={4}
              style={[st.field, { color: c.label, borderColor: c.sep, minHeight: 90, textAlignVertical: "top" }]}
            />
            {sent && (
              <Text style={{ color: "#10B981", fontSize: 13, fontWeight: "700" }}>
                Ticket logged! Our team replies within 24 hours on working days.
              </Text>
            )}
            <Pressable
              onPress={submitTicket}
              disabled={!subject.trim() || !message.trim()}
              style={[st.btn, { backgroundColor: subject.trim() && message.trim() ? c.accent : c.fill }]}
            >
              <Text style={{ color: subject.trim() && message.trim() ? "#111" : c.label2, fontWeight: "800", fontSize: 15 }}>
                Submit Request
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  quickCard: { flex: 1, padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, gap: 6 },
  qIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  hd: { fontSize: 12, fontWeight: "700", letterSpacing: 0.4, marginLeft: 4 },
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 42, borderRadius: 12, paddingHorizontal: 12 },
  group: { borderRadius: 16, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  faqRow: { padding: 14 },
  form: { padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, gap: 10 },
  field: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  btn: { borderRadius: 12, paddingVertical: 13, alignItems: "center" },
});
