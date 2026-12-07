import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { inr } from "../lib/supabase";
import { useColors } from "../lib/theme";
import { useStore, addToCart, setQty, toggleSaveP } from "../lib/store";
import { requireAccount } from "../lib/auth";

export type Product = {
  id: string; name: string; material?: string;
  price: number; regular_price?: number | null; image_url: string;
};

export default function ProductCard({ p, stock }: { p: Product; stock?: number }) {
  const c = useColors();
  const router = useRouter();
  const saved = useStore((s) => s.savedP.includes(p.id));
  const qty = useStore((s) => s.cart.find((x) => x.id === p.id)?.qty ?? 0);
  // Unknown stock still allows adding; nfil3d.com confirms stock at checkout.
  const canAdd = typeof stock !== "number" || stock > qty;
  const onSale = !!p.regular_price && p.regular_price > p.price;
  const off = onSale ? Math.round((1 - p.price / (p.regular_price as number)) * 100) : 0;

  // + adds straight to the cart from the card, no sign-in and no page change.
  const add = () => {
    if (canAdd) addToCart({ id: p.id, name: p.name, image_url: p.image_url, price: p.price });
  };

  return (
    <Pressable style={styles.wrap} onPress={() => router.push(`/product/${p.id}`)}>
      <View style={[styles.ph, { backgroundColor: c.ph }]}>
        <Image source={{ uri: p.image_url }} style={styles.img} contentFit="contain" transition={120} />
        {onSale && (
          <View style={[styles.badge, { backgroundColor: c.accent }]}>
            <Text style={styles.badgeT}>{off}% off</Text>
          </View>
        )}
        <Pressable
          hitSlop={8}
          style={styles.heart}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Remove from saved" : "Save"}
          onPress={(e) => { e.stopPropagation(); if (requireAccount(router)) toggleSaveP(p.id); }}
        >
          <Ionicons name={saved ? "heart" : "heart-outline"} size={17} color={saved ? c.heart : "#fff"} />
        </Pressable>
        {qty === 0 ? (
          <Pressable style={[styles.add, !canAdd && { opacity: 0.5 }]} accessibilityRole="button" accessibilityLabel={canAdd ? "Add to cart" : "Out of stock"} accessibilityState={{ disabled: !canAdd }} hitSlop={6} onPress={(e) => { e.stopPropagation(); add(); }}>
            <Ionicons name="add" size={20} color="#fff" />
          </Pressable>
        ) : (
          <View style={styles.stepper}>
            <Pressable hitSlop={6} accessibilityLabel="Decrease quantity" onPress={(e) => { e.stopPropagation(); setQty(p.id, -1); }} style={styles.stepBtn}>
              <Ionicons name="remove" size={16} color="#fff" />
            </Pressable>
            <Text style={styles.stepQty}>{qty}</Text>
            <Pressable hitSlop={6} accessibilityLabel="Increase quantity" onPress={(e) => { e.stopPropagation(); if (canAdd) setQty(p.id, 1); }} accessibilityState={{ disabled: !canAdd }} style={[styles.stepBtn, !canAdd && { opacity: 0.5 }]}>
              <Ionicons name="add" size={16} color="#fff" />
            </Pressable>
          </View>
        )}
      </View>
      <Text numberOfLines={2} style={[styles.name, { color: c.label }]}>{p.name}</Text>
      <View style={styles.priceRow}>
        <Text style={[styles.price, { color: c.label }]}>{inr(p.price)}</Text>
        {onSale && <Text style={[styles.strike, { color: c.label2 }]}>{inr(p.regular_price as number)}</Text>}
      </View>
      <Text style={[styles.excl, { color: c.label2 }]}>
        incl. GST{typeof stock === "number" ? (stock > 0 ? "" : " · Out of stock") : ""}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 0 },
  ph: { borderRadius: 18, aspectRatio: 1, overflow: "hidden", position: "relative" },
  img: { width: "100%", height: "100%" },
  badge: { position: "absolute", top: 10, left: 10, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  badgeT: { fontSize: 11, fontWeight: "800", color: "#111" },
  heart: {
    position: "absolute", top: 8, right: 8, width: 32, height: 32, borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.32)", alignItems: "center", justifyContent: "center",
  },
  add: {
    position: "absolute", right: 8, bottom: 8, width: 34, height: 34, borderRadius: 17,
    backgroundColor: "#000", alignItems: "center", justifyContent: "center",
  },
  stepper: {
    position: "absolute", right: 8, bottom: 8, flexDirection: "row", alignItems: "center",
    backgroundColor: "#000", borderRadius: 999, padding: 3,
  },
  stepBtn: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  stepQty: { color: "#fff", fontSize: 13, fontWeight: "800", minWidth: 20, textAlign: "center" },
  name: { fontWeight: "600", fontSize: 13.5, marginTop: 8, lineHeight: 18 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 2, flexWrap: "wrap" },
  price: { fontWeight: "700", fontSize: 15 },
  strike: { fontSize: 12, textDecorationLine: "line-through" },
  excl: { fontSize: 11, marginTop: 1 },
});
