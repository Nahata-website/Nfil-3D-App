import React, { useRef, useState } from "react";
import { Animated, View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { inr, exGst } from "../lib/supabase";
import { useColors } from "../lib/theme";
import { useStore, addToCart, setQty, toggleSaveP } from "../lib/store";

export type Product = {
  id: string; name: string; material?: string;
  price: number; regular_price?: number | null; image_url: string;
};

export default function ProductCard({ p, stock }: { p: Product; stock?: number }) {
  const c = useColors();
  const router = useRouter();
  const saved = useStore((s) => s.savedP.includes(p.id));
  const qty = useStore((s) => s.cart.find((x) => x.id === p.id)?.qty ?? 0);
  const onSale = !!p.regular_price && p.regular_price > p.price;
  const off = onSale ? Math.round((1 - p.price / (p.regular_price as number)) * 100) : 0;
  const outOfStock = typeof stock === "number" && stock <= 0;

  const [justAdded, setJustAdded] = useState(false);
  const heartScale = useRef(new Animated.Value(1)).current;

  const onToggleSave = (e: any) => {
    e.stopPropagation();
    heartScale.setValue(0.75);
    Animated.spring(heartScale, { toValue: 1, friction: 4, tension: 220, useNativeDriver: true }).start();
    toggleSaveP(p.id);
  };

  const add = () => {
    if (outOfStock) return;
    addToCart({ id: p.id, name: p.name, image_url: p.image_url, price: p.price });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 750);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${p.name}, ${inr(exGst(p.price))}`}
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.9 }]}
      onPress={() => router.push(`/product/${p.id}`)}
    >
      <View style={[styles.ph, { backgroundColor: "#FFFFFF", borderColor: c.sep }]}>
        <Image source={{ uri: p.image_url }} style={styles.img} contentFit="contain" transition={120} />
        {onSale && (
          <View style={[styles.badge, { backgroundColor: c.accent }]}>
            <Text style={styles.badgeT}>{off}% off</Text>
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
          hitSlop={10}
          style={({ pressed }) => [styles.heart, pressed && { transform: [{ scale: 0.88 }] }]}
          onPress={onToggleSave}
        >
          <Animated.View style={{ transform: [{ scale: heartScale }] }}>
            <Ionicons name={saved ? "heart" : "heart-outline"} size={18} color={saved ? c.heart : "#fff"} />
          </Animated.View>
        </Pressable>
        {qty === 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={outOfStock ? `${p.name} out of stock` : `Add ${p.name} to cart`}
            style={({ pressed }) => [
              styles.add,
              outOfStock && { backgroundColor: "rgba(0,0,0,0.28)" },
              justAdded && { backgroundColor: "#10B981" },
              pressed && !outOfStock && { transform: [{ scale: 0.9 }] },
            ]}
            disabled={outOfStock}
            hitSlop={10}
            onPress={(e) => { e.stopPropagation(); add(); }}
          >
            <Ionicons name={outOfStock ? "ban-outline" : justAdded ? "checkmark" : "add"} size={outOfStock ? 17 : 20} color="#fff" />
          </Pressable>
        ) : (
          <View style={[styles.stepper, justAdded && { backgroundColor: "#10B981" }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Decrease ${p.name} quantity`}
              hitSlop={10}
              onPress={(e) => { e.stopPropagation(); setQty(p.id, -1); }}
              style={styles.stepBtn}
            >
              <Ionicons name="remove" size={16} color="#fff" />
            </Pressable>
            <Text style={styles.stepQty}>{qty}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Increase ${p.name} quantity`}
              hitSlop={10}
              onPress={(e) => { e.stopPropagation(); setQty(p.id, 1); }}
              style={styles.stepBtn}
            >
              <Ionicons name="add" size={16} color="#fff" />
            </Pressable>
          </View>
        )}
      </View>
      <Text numberOfLines={2} style={[styles.name, { color: c.label }]}>{p.name}</Text>
      <View style={styles.priceRow}>
        <Text style={[styles.price, { color: c.label }]}>{inr(exGst(p.price))}</Text>
        {onSale && <Text style={[styles.strike, { color: c.label2 }]}>{inr(exGst(p.regular_price as number))}</Text>}
      </View>
      <View style={styles.metaRow}>
        <Text style={[styles.excl, { color: c.label2 }]}>excl. GST</Text>
        {typeof stock === "number" && (
          <Text style={[styles.stockDot, { color: stock > 0 ? "#10B981" : "#EF4444" }]}>
            · {stock > 0 ? "In stock" : "Out of stock"}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 0 },
  ph: { borderRadius: 24, aspectRatio: 1, overflow: "hidden", position: "relative", borderWidth: StyleSheet.hairlineWidth },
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
  name: { fontWeight: "600", fontSize: 13, marginTop: 10, lineHeight: 19, minHeight: 38 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 4, flexWrap: "wrap" },
  price: { fontWeight: "700", fontSize: 14.5 },
  strike: { fontSize: 11.5, textDecorationLine: "line-through" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  excl: { fontSize: 11 },
  stockDot: { fontSize: 11, fontWeight: "700" },
});
