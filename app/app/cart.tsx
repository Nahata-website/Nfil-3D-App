import { useState } from "react";
import { View, Text, Image, Pressable, FlatList, TextInput, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, Stack } from "expo-router";
import { inr, exGst } from "../lib/supabase";
import { useStore, addToCart, setQty, removeLine, exSubtotal, cartCount } from "../lib/store";
import { useColors } from "../lib/theme";
import LiquidGlass from "../components/LiquidGlass";

const FREE_EXPRESS_AT = 1999;

export default function Cart() {
  const router = useRouter();
  const c = useColors();
  const cart = useStore((s) => s.cart);
  const sub = useStore(exSubtotal);
  const count = useStore(cartCount);
  const [removed, setRemoved] = useState<any>(null);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoMsg, setPromoMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const discount =
    appliedPromo === "NFIL10"
      ? Math.round(sub * 0.1)
      : appliedPromo === "PRINT200" && sub >= 1500
        ? 200
        : 0;
  const discountedSub = Math.max(0, sub - discount);
  const gst = Math.round(discountedSub * 0.18);
  const total = discountedSub + gst;
  const pct = Math.min(100, Math.round((sub / FREE_EXPRESS_AT) * 100));
  const remaining = Math.max(0, FREE_EXPRESS_AT - sub);

  const applyPromo = (codeRaw?: string) => {
    const code = (codeRaw ?? promoInput).trim().toUpperCase();
    if (!code) return;
    if (code === "NFIL10") {
      setAppliedPromo("NFIL10");
      setPromoInput("NFIL10");
      setPromoMsg({ text: "NFIL10 applied — 10% off!", ok: true });
    } else if (code === "PRINT200") {
      if (sub < 1500) {
        setPromoMsg({ text: "PRINT200 requires ₹1,500+ subtotal.", ok: false });
      } else {
        setAppliedPromo("PRINT200");
        setPromoInput("PRINT200");
        setPromoMsg({ text: "PRINT200 applied — ₹200 off!", ok: true });
      }
    } else {
      setPromoMsg({ text: "Invalid code. Try NFIL10 or PRINT200.", ok: false });
    }
  };

  const handleRemove = (item: any) => {
    setRemoved(item);
    removeLine(item.id);
  };

  const handleUndo = () => {
    if (!removed) return;
    addToCart({ id: removed.id, name: removed.name, image_url: removed.image_url, price: removed.price }, removed.qty || 1);
    setRemoved(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: `Cart${count ? ` (${count})` : ""}`, headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      {cart.length === 0 ? (
        <View style={st.empty}>
          <Ionicons name="cart-outline" size={44} color={c.label2} />
          <Text style={{ color: c.label, fontSize: 18, fontWeight: "700" }}>Your cart is empty</Text>
          <Text style={{ color: c.label2, fontSize: 13 }}>Add filaments, 3D printers, or 3D pens to get started.</Text>
          {removed && (
            <Pressable onPress={handleUndo} style={[st.undoPill, { backgroundColor: c.fill }]}>
              <Ionicons name="arrow-undo" size={15} color={c.label} />
              <Text style={{ color: c.label, fontWeight: "700", fontSize: 13 }}>Undo remove "{removed.name}"</Text>
            </Pressable>
          )}
          <Pressable style={[st.browse, { backgroundColor: c.accent }]} onPress={() => router.replace("/(tabs)/shop")}>
            <Text style={{ color: c.accentFg, fontWeight: "800" }}>Browse products</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={cart} keyExtractor={(l) => l.id}
            contentContainerStyle={{ padding: 16, gap: 12, maxWidth: 720, width: "100%", alignSelf: "center" }}
            ListHeaderComponent={
              <View style={[st.goalCard, { backgroundColor: c.card, borderColor: c.sep }]}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name={remaining === 0 ? "checkmark-circle" : "rocket-outline"} size={18} color={remaining === 0 ? "#10B981" : "#F59E0B"} />
                  <Text style={{ color: c.label, fontSize: 13, fontWeight: "700", flex: 1 }}>
                    {remaining === 0
                      ? "Unlocked: Free Express Dispatch & 2× N-Coins!"
                      : `Add ${inr(remaining)} more for Free Express Dispatch + 2× N-Coins`}
                  </Text>
                </View>
                <View style={[st.track, { backgroundColor: c.fill }]}>
                  <View style={[st.fill, { width: `${pct}%`, backgroundColor: remaining === 0 ? "#10B981" : c.accent }]} />
                </View>
              </View>
            }
            ListFooterComponent={
              <View style={[st.promoCard, { backgroundColor: c.card, borderColor: c.sep }]}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                  <Text style={{ color: c.label, fontSize: 13, fontWeight: "700" }}>Have a promo code?</Text>
                  {!appliedPromo && (
                    <Pressable onPress={() => applyPromo("NFIL10")} style={[st.quickTag, { backgroundColor: c.fill }]}>
                      <Text style={{ color: c.label, fontSize: 11, fontWeight: "700" }}>Use NFIL10</Text>
                    </Pressable>
                  )}
                </View>
                <View style={st.promoRow}>
                  <TextInput
                    value={promoInput}
                    onChangeText={(t) => { setPromoInput(t); setPromoMsg(null); }}
                    placeholder="Enter NFIL10 or PRINT200"
                    placeholderTextColor={c.label2}
                    autoCapitalize="characters"
                    style={[st.promoIn, { color: c.label, backgroundColor: c.fill }]}
                  />
                  {appliedPromo ? (
                    <Pressable
                      onPress={() => { setAppliedPromo(null); setPromoInput(""); setPromoMsg(null); }}
                      style={[st.promoBtn, { backgroundColor: c.fill }]}
                    >
                      <Text style={{ color: c.bad, fontWeight: "800", fontSize: 12 }}>Remove</Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={() => applyPromo()} style={[st.promoBtn, { backgroundColor: c.accent }]}>
                      <Text style={{ color: "#111", fontWeight: "800", fontSize: 12 }}>Apply</Text>
                    </Pressable>
                  )}
                </View>
                {promoMsg && (
                  <Text style={{ color: promoMsg.ok ? "#10B981" : c.bad, fontSize: 12, fontWeight: "600" }}>{promoMsg.text}</Text>
                )}
              </View>
            }
            renderItem={({ item }) => (
              <View style={[st.row, { backgroundColor: c.card, borderColor: c.sep }]}>
                <View style={[st.ph, { backgroundColor: "#FFFFFF" }]}>
                  <Image source={{ uri: item.image_url }} style={{ width: "100%", height: "100%" }} resizeMode="contain" />
                </View>
                <View style={{ flex: 1, justifyContent: "space-between", gap: 6 }}>
                  <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                    <Text numberOfLines={2} style={[st.name, { color: c.label, flex: 1 }]}>{item.name}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`} onPress={() => handleRemove(item)} hitSlop={10}>
                      <Ionicons name="trash-outline" size={17} color={c.label2} />
                    </Pressable>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <Text style={[st.price, { color: c.label }]}>{inr(exGst(item.price) * item.qty)}</Text>
                    <View style={[st.qtyPill, { borderColor: c.sep, backgroundColor: c.fill }]}>
                      <Pressable accessibilityRole="button" accessibilityLabel="Decrease quantity" onPress={() => setQty(item.id, -1)} hitSlop={10} style={st.qStepBtn}>
                        <Ionicons name="remove" size={14} color={c.label} />
                      </Pressable>
                      <Text style={[st.qn, { color: c.label }]}>{item.qty}</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel="Increase quantity" onPress={() => setQty(item.id, 1)} hitSlop={10} style={st.qStepBtn}>
                        <Ionicons name="add" size={14} color={c.label} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            )} />
          {removed && (
            <Pressable onPress={handleUndo} style={[st.undoBar, { backgroundColor: "#141418" }]}>
              <Text numberOfLines={1} style={{ color: "#fff", fontSize: 13, flex: 1 }}>Removed {removed.name}</Text>
              <Text style={{ color: "#F7D347", fontSize: 13, fontWeight: "800" }}>UNDO</Text>
            </Pressable>
          )}
          <LiquidGlass style={st.bar}>
            <View style={{ maxWidth: 720, width: "100%", alignSelf: "center", gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.label2, fontSize: 13 }}>Subtotal ({count} items)</Text>
                <Text style={{ color: c.label, fontWeight: "600", fontSize: 13 }}>{inr(sub)}</Text>
              </View>
              {discount > 0 && (
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ color: "#10B981", fontSize: 13, fontWeight: "600" }}>Promo ({appliedPromo})</Text>
                  <Text style={{ color: "#10B981", fontWeight: "700", fontSize: 13 }}>−{inr(discount)}</Text>
                </View>
              )}
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.label2, fontSize: 13 }}>Est. GST (18%)</Text>
                <Text style={{ color: c.label, fontWeight: "600", fontSize: 13 }}>{inr(gst)}</Text>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4, marginBottom: 10 }}>
                <Text style={{ color: c.label, fontWeight: "800", fontSize: 16 }}>Total (incl. GST)</Text>
                <Text style={{ color: c.label, fontWeight: "900", fontSize: 17 }}>{inr(total)}</Text>
              </View>
              <Pressable style={[st.cta, { backgroundColor: c.accent }]} onPress={() => router.push("/checkout")}>
                <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 16 }}>Proceed to Checkout</Text>
              </Pressable>
            </View>
          </LiquidGlass>
        </>
      )}
    </View>
  );
}
const st = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 24 },
  browse: { paddingHorizontal: 22, paddingVertical: 13, borderRadius: 14, marginTop: 4 },
  goalCard: { padding: 13, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, gap: 8 },
  track: { height: 7, borderRadius: 999, overflow: "hidden" },
  fill: { height: "100%", borderRadius: 999 },
  undoPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  undoBar: { marginHorizontal: 16, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  promoCard: { padding: 13, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, gap: 9 },
  quickTag: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  promoRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  promoIn: { flex: 1, height: 38, borderRadius: 10, paddingHorizontal: 11, fontSize: 13, fontWeight: "600" },
  promoBtn: { height: 38, paddingHorizontal: 14, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", gap: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 18, padding: 12 },
  ph: { width: 74, height: 74, borderRadius: 14, alignItems: "center", justifyContent: "center", padding: 4 },
  name: { fontWeight: "600", fontSize: 13.5, lineHeight: 18 },
  price: { fontWeight: "700", fontSize: 15 },
  qtyPill: { flexDirection: "row", alignItems: "center", borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 4, paddingVertical: 2 },
  qStepBtn: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  qn: { fontSize: 13.5, fontWeight: "700", minWidth: 20, textAlign: "center" },
  bar: { padding: 16, paddingBottom: 28, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  cta: { borderRadius: 14, alignItems: "center", paddingVertical: 16 },
});
