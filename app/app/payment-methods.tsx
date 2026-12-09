import { useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, TextInput, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useRouter } from "expo-router";
import { useColors } from "../lib/theme";

const STORAGE_KEY = "nfil3d_payment_methods_v1";

type PayMethod = "UPI" | "Card" | "NetBanking" | "COD";

const METHODS: { id: PayMethod; title: string; sub: string; icon: string; color: string }[] = [
  { id: "UPI", title: "UPI (GPay / PhonePe / Paytm)", sub: "Instant zero-fee checkout", icon: "flash-outline", color: "#5F259F" },
  { id: "Card", title: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay", icon: "card-outline", color: "#0A84FF" },
  { id: "NetBanking", title: "NetBanking", sub: "All major Indian banks", icon: "business-outline", color: "#10B981" },
  { id: "COD", title: "Cash on Delivery", sub: "Pay when your spool arrives", icon: "cash-outline", color: "#F59E0B" },
];

export default function PaymentMethodsScreen() {
  const c = useColors();
  const router = useRouter();
  const [defaultMethod, setDefaultMethod] = useState<PayMethod>("UPI");
  const [upiIds, setUpiIds] = useState<string[]>(["creator@okicici"]);
  const [newUpi, setNewUpi] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.defaultMethod) setDefaultMethod(parsed.defaultMethod);
        if (Array.isArray(parsed.upiIds)) setUpiIds(parsed.upiIds);
      })
      .catch(() => {});
  }, []);

  const persist = (method: PayMethod, ids: string[]) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ defaultMethod: method, upiIds: ids })).catch(() => {});
  };

  const selectMethod = (m: PayMethod) => {
    setDefaultMethod(m);
    persist(m, upiIds);
    setNotice(`Default payment set to ${m}`);
  };

  const addUpi = () => {
    const v = newUpi.trim().toLowerCase();
    if (!v.includes("@") || v.length < 5) {
      setNotice("Enter a valid UPI ID (e.g. name@okaxis)");
      return;
    }
    if (upiIds.includes(v)) {
      setNotice("This UPI ID is already saved.");
      return;
    }
    const next = [v, ...upiIds];
    setUpiIds(next);
    setNewUpi("");
    persist(defaultMethod, next);
    setNotice(`Saved UPI ID ${v}`);
  };

  const removeUpi = (id: string) => {
    const next = upiIds.filter((x) => x !== id);
    setUpiIds(next);
    persist(defaultMethod, next);
    setNotice(`Removed ${id}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Payment & UPI", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <View style={{ gap: 8 }}>
          <Text style={[st.hd, { color: c.label2 }]}>DEFAULT PAYMENT METHOD</Text>
          <View style={[st.group, { backgroundColor: c.card, borderColor: c.sep }]}>
            {METHODS.map((m, i) => {
              const selected = defaultMethod === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => selectMethod(m.id)}
                  style={[st.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}
                >
                  <View style={[st.icn, { backgroundColor: m.color }]}>
                    <Ionicons name={m.icon as any} size={16} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.label, fontSize: 15, fontWeight: "700" }}>{m.title}</Text>
                    <Text style={{ color: c.label2, fontSize: 12 }}>{m.sub}</Text>
                  </View>
                  <Ionicons
                    name={selected ? "checkmark-circle" : "ellipse-outline"}
                    size={22}
                    color={selected ? "#10B981" : c.label2}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[st.hd, { color: c.label2 }]}>SAVED UPI IDS</Text>
          <View style={[st.group, { backgroundColor: c.card, borderColor: c.sep }]}>
            {upiIds.length === 0 ? (
              <Text style={{ color: c.label2, padding: 14, fontSize: 14 }}>No saved UPI IDs yet.</Text>
            ) : (
              upiIds.map((id, i) => (
                <View key={id} style={[st.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}>
                  <Ionicons name="at-circle-outline" size={22} color="#5F259F" />
                  <Text style={{ color: c.label, fontSize: 15, fontWeight: "600", flex: 1 }}>{id}</Text>
                  <Pressable onPress={() => removeUpi(id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color={c.bad} />
                  </Pressable>
                </View>
              ))
            )}
          </View>

          <View style={[st.addRow, { backgroundColor: c.card, borderColor: c.sep }]}>
            <TextInput
              value={newUpi}
              onChangeText={setNewUpi}
              placeholder="Add UPI ID (e.g. name@okhdfcbank)"
              placeholderTextColor={c.label2}
              autoCapitalize="none"
              style={[st.input, { color: c.label }]}
            />
            <Pressable onPress={addUpi} style={[st.addBtn, { backgroundColor: c.accent }]}>
              <Text style={{ color: "#111", fontWeight: "800", fontSize: 13 }}>Save</Text>
            </Pressable>
          </View>
        </View>

        {notice && <Text style={{ color: "#10B981", fontSize: 13, fontWeight: "700", textAlign: "center" }}>{notice}</Text>}

        <Pressable onPress={() => router.push("/cart")} style={[st.cta, { backgroundColor: c.accent }]}>
          <Text style={{ color: "#111", fontWeight: "800", fontSize: 15 }}>Go to Cart & Checkout</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  hd: { fontSize: 12, fontWeight: "700", letterSpacing: 0.4, marginLeft: 4 },
  group: { borderRadius: 16, overflow: "hidden", borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 13 },
  icn: { width: 32, height: 32, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  addRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 8, paddingLeft: 14, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, fontSize: 14, paddingVertical: 6 },
  addBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10 },
  cta: { borderRadius: 14, paddingVertical: 14, alignItems: "center" },
});
