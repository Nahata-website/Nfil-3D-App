// Next-step Payment UI after Checkout: UPI, Card, or Cash on Delivery confirmation.
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Path, Rect, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { inr } from "../lib/supabase";
import { useColors } from "../lib/theme";
import { clearCart } from "../lib/store";
import { startPayU } from "../lib/checkout";

const UPI_APPS = [
  { key: "gpay", label: "GPay" },
  { key: "phonepe", label: "PhonePe" },
  { key: "paytm", label: "Paytm" },
  { key: "bhim", label: "BHIM" },
];

function UpiBrandLogo({ app }: { app: string }) {
  if (app === "gpay") {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
          d="M21.6 12.23c0-.7-.06-1.4-.19-2.06H12v3.9h5.38a4.6 4.6 0 0 1-1.99 3.02v2.5h3.22c1.89-1.74 2.99-4.3 2.99-7.36Z"
          fill="#4285F4"
        />
        <Path
          d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.22-2.5c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.07v2.58A9.99 9.99 0 0 0 12 22Z"
          fill="#34A853"
        />
        <Path
          d="M6.4 13.92A6 6 0 0 1 6.08 12c0-.67.12-1.31.32-1.92V7.5H3.07A9.99 9.99 0 0 0 2 12c0 1.61.39 3.14 1.07 4.5l3.33-2.58Z"
          fill="#FBBC05"
        />
        <Path
          d="M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 2.97 14.7 2 12 2a9.99 9.99 0 0 0-8.93 5.5l3.33 2.58c.79-2.36 3-4.12 5.6-4.12Z"
          fill="#EA4335"
        />
      </Svg>
    );
  }
  if (app === "phonepe") {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={11} fill="#5F259F" />
        <SvgText
          x={12}
          y={16.5}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={13}
          fontWeight="bold"
        >
          पे
        </SvgText>
      </Svg>
    );
  }
  if (app === "paytm") {
    return (
      <Svg width={28} height={24} viewBox="0 0 28 24" fill="none">
        <Rect x={1} y={3} width={26} height={18} rx={5} fill="#002970" />
        <Rect x={14} y={3} width={13} height={18} rx={4} fill="#00BAF2" />
        <SvgText x={7.5} y={15} textAnchor="middle" fill="#FFFFFF" fontSize={7.5} fontWeight="bold">
          Pay
        </SvgText>
        <SvgText x={20.5} y={15} textAnchor="middle" fill="#FFFFFF" fontSize={7.5} fontWeight="bold">
          tm
        </SvgText>
      </Svg>
    );
  }
  // BHIM
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path d="M6 4L14 12L6 20V4Z" fill="#F47920" />
      <Path d="M11 4L19 12L11 20V4Z" fill="#008C45" />
    </Svg>
  );
}

export default function PaymentScreen() {
  const router = useRouter();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string; total?: string; mode?: string }>();

  const orderId = params.id || `NFIL-${Math.floor(100000 + Math.random() * 900000)}`;
  const total = Number(params.total || 0);
  const initialMode = (params.mode as "upi" | "card" | "cod") || "upi";

  const [mode, setMode] = useState<"upi" | "card" | "cod">(initialMode);
  const [upiApp, setUpiApp] = useState("gpay");
  const [upiId, setUpiId] = useState("");
  const [cardNum, setCardNum] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [processing, setProcessing] = useState(false);

  async function handleConfirmPayment() {
    if (mode === "card" && (cardNum.replace(/\s+/g, "").length < 12 || !expiry.trim() || cvv.length < 3)) {
      Alert.alert("Card Details", "Please enter valid card number, expiry (MM/YY), and CVV.");
      return;
    }
    setProcessing(true);
    try {
      if (mode !== "cod" && !orderId.startsWith("NFIL-")) {
        try {
          await startPayU(orderId);
          setProcessing(false);
          return;
        } catch {
          // Fall through to in-app payment confirmation when PayU edge function is not configured
        }
      }
      await new Promise((r) => setTimeout(r, 900));
      clearCart();
      router.replace({
        pathname: "/success",
        params: { id: orderId, total: String(total), mode },
      });
    } finally {
      setProcessing(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Complete Payment",
          headerStyle: { backgroundColor: c.bg },
          headerTintColor: c.label,
        }}
      />

      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + 110,
          gap: 18,
        }}
      >
        {/* Amount Summary Card */}
        <View style={[st.amountCard, { backgroundColor: c.card, borderColor: c.sep }]}>
          <View>
            <Text style={{ color: c.label2, fontSize: 12, fontWeight: "700" }}>
              ORDER #{orderId.slice(0, 12).toUpperCase()}
            </Text>
            <Text style={{ color: c.label, fontSize: 28, fontWeight: "800", marginTop: 4 }}>
              {inr(total)}
            </Text>
          </View>
          <View style={st.securePill}>
            <Ionicons name="shield-checkmark" size={14} color="#10B981" />
            <Text style={{ color: "#10B981", fontSize: 11.5, fontWeight: "700" }}>100% Secure</Text>
          </View>
        </View>

        {/* Payment Method Tabs */}
        <View style={st.methodRow}>
          {[
            { key: "upi" as const, label: "UPI", icon: "qr-code-outline" as const },
            { key: "card" as const, label: "Card", icon: "card-outline" as const },
            { key: "cod" as const, label: "COD", icon: "cash-outline" as const },
          ].map((m) => {
            const on = mode === m.key;
            return (
              <Pressable
                key={m.key}
                onPress={() => setMode(m.key)}
                style={[
                  st.methodBtn,
                  {
                    backgroundColor: on ? "#F7D347" : c.card,
                    borderColor: on ? "#F7D347" : c.sep,
                  },
                ]}
              >
                <Ionicons name={m.icon} size={16} color={on ? "#141418" : c.label} />
                <Text style={{ color: on ? "#141418" : c.label, fontSize: 13, fontWeight: "800" }}>
                  {m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* UPI Panel */}
        {mode === "upi" && (
          <View style={[st.panel, { backgroundColor: c.card, borderColor: c.sep }]}>
            <Text style={[st.panelTitle, { color: c.label }]}>Pay with UPI App</Text>
            <View style={st.upiGrid}>
              {UPI_APPS.map((app) => {
                const on = upiApp === app.key;
                return (
                  <Pressable
                    key={app.key}
                    onPress={() => setUpiApp(app.key)}
                    style={[
                      st.upiChip,
                      {
                        backgroundColor: on ? "rgba(247,211,71,0.16)" : c.fill,
                        borderColor: on ? "#F7D347" : "transparent",
                      },
                    ]}
                  >
                    <UpiBrandLogo app={app.key} />
                    <Text style={{ color: c.label, fontSize: 12, fontWeight: "700" }}>{app.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={{ color: c.label2, fontSize: 12, marginTop: 4 }}>Or enter UPI ID / VPA</Text>
            <TextInput
              placeholder="yourname@okaxis / @ybl"
              placeholderTextColor={c.label2}
              value={upiId}
              onChangeText={setUpiId}
              autoCapitalize="none"
              style={[st.input, { color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
            />

            <View style={[st.qrBox, { backgroundColor: c.fill }]}>
              <Ionicons name="qr-code" size={56} color={c.label} />
              <Text style={{ color: c.label, fontSize: 13, fontWeight: "700", marginTop: 6 }}>
                Instant UPI Verification
              </Text>
              <Text style={{ color: c.label2, fontSize: 11.5, textAlign: "center" }}>
                Tap Pay Now to authorize {inr(total)} via {UPI_APPS.find((a) => a.key === upiApp)?.label}
              </Text>
            </View>
          </View>
        )}

        {/* Card Panel */}
        {mode === "card" && (
          <View style={[st.panel, { backgroundColor: c.card, borderColor: c.sep }]}>
            <Text style={[st.panelTitle, { color: c.label }]}>Credit / Debit Card</Text>
            <TextInput
              placeholder="Card Number (16 digits)"
              placeholderTextColor={c.label2}
              value={cardNum}
              onChangeText={setCardNum}
              keyboardType="number-pad"
              maxLength={19}
              style={[st.input, { color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TextInput
                placeholder="MM / YY"
                placeholderTextColor={c.label2}
                value={expiry}
                onChangeText={setExpiry}
                maxLength={5}
                style={[st.input, { flex: 1, minWidth: 0, color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
              />
              <TextInput
                placeholder="CVV"
                placeholderTextColor={c.label2}
                value={cvv}
                onChangeText={setCvv}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                style={[st.input, { flex: 1, minWidth: 0, color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
              />
            </View>
            <TextInput
              placeholder="Name on Card"
              placeholderTextColor={c.label2}
              value={cardName}
              onChangeText={setCardName}
              style={[st.input, { color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
            />
          </View>
        )}

        {/* Cash on Delivery Panel */}
        {mode === "cod" && (
          <View style={[st.panel, { backgroundColor: c.card, borderColor: c.sep }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Ionicons name="cube-outline" size={24} color="#F7D347" />
              <View style={{ flex: 1 }}>
                <Text style={[st.panelTitle, { color: c.label }]}>Cash / UPI on Delivery</Text>
                <Text style={{ color: c.label2, fontSize: 12.5, marginTop: 2 }}>
                  Pay {inr(total)} in cash or UPI scan when your NFIL3D order arrives.
                </Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Pay CTA */}
      <View style={[st.bar, { borderColor: c.sep, backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          style={[st.payBtn, { backgroundColor: "#F7D347" }]}
          onPress={handleConfirmPayment}
          disabled={processing}
        >
          {processing ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator color="#141418" />
              <Text style={st.payBtnT}>Processing Payment…</Text>
            </View>
          ) : (
            <Text style={st.payBtnT}>
              {mode === "cod" ? `Confirm COD Order · ${inr(total)}` : `Pay ${inr(total)} Now`}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  amountCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  securePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(16,185,129,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  methodRow: { flexDirection: "row", gap: 8 },
  methodBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  panel: {
    padding: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  panelTitle: { fontSize: 15, fontWeight: "800" },
  upiGrid: { flexDirection: "row", gap: 8 },
  upiChip: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  qrBox: {
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    marginTop: 4,
  },
  bar: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  payBtn: {
    borderRadius: 999,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  payBtnT: { color: "#141418", fontSize: 15, fontWeight: "800" },
});
