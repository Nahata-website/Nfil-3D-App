import React, { useRef, useState } from "react";
import { Animated, View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { inr, exGst } from "../lib/supabase";
import { useColors } from "../lib/theme";
import { useStore, addToCart, setQty, toggleSaveP } from "../lib/store";
import LiquidGlass from "./LiquidGlass";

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
      // Web: no <button> role, since the card holds its own buttons (nested <button> is invalid HTML).
      accessibilityRole={Platform.OS === "web" ? undefined : "button"}
      accessibilityLabel={`${p.name}, ${inr(exGst(p.price))}`}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: c.card, borderColor: c.sep },
        pressed && { opacity: 0.92 },
      ]}
      onPress={() => router.push(`/product/${p.id}`)}
    >
      <View style={styles.imgWrap}>
        <Image source={{ uri: p.image_url }} style={styles.img} contentFit="contain" transition={120} />
        {onSale && (
          <View style={[styles.badge, { backgroundColor: c.accent }]}>
            <Text style={styles.badgeT}>{off}% OFF</Text>
          </View>
        )}
        <LiquidGlass variant="clear" style={styles.heart}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
            hitSlop={10}
            style={({ pressed }) => [styles.heartBtn, pressed && { transform: [{ scale: 0.88 }] }]}
            onPress={onToggleSave}
          >
            <Animated.View style={{ transform: [{ scale: heartScale }] }}>
              <Ionicons name={saved ? "heart" : "heart-outline"} size={17} color={saved ? c.heart : "#555"} />
            </Animated.View>
          </Pressable>
        </LiquidGlass>
      </View>

      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.subMeta, { color: c.label2 }]}>
          {p.material || "NFIL3D"}{typeof stock === "number" ? (stock > 0 ? " · In stock" : " · Out of stock") : ""}
        </Text>
        <Text numberOfLines={2} style={[styles.name, { color: c.label }]}>{p.name}</Text>

        <View style={styles.bottomRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.price, { color: c.label }]}>{inr(exGst(p.price))}</Text>
            {onSale ? (
              <Text style={[styles.strike, { color: c.label2 }]}>{inr(exGst(p.regular_price as number))}</Text>
            ) : (
              <Text style={[styles.excl, { color: c.label2 }]}>excl. GST</Text>
            )}
          </View>

          {qty === 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={outOfStock ? `${p.name} out of stock` : `Add ${p.name} to cart`}
              style={({ pressed }) => [
                styles.add,
                { backgroundColor: justAdded ? "#10B981" : outOfStock ? c.fill : c.label },
                pressed && !outOfStock && { transform: [{ scale: 0.9 }] },
              ]}
              disabled={outOfStock}
              hitSlop={10}
              onPress={(e) => { e.stopPropagation(); add(); }}
            >
              <Ionicons
                name={outOfStock ? "ban-outline" : justAdded ? "checkmark" : "add"}
                size={outOfStock ? 15 : 18}
                color={outOfStock ? c.label2 : c.bg}
              />
            </Pressable>
          ) : (
            <View style={[styles.stepper, { backgroundColor: justAdded ? "#10B981" : c.label }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Decrease ${p.name} quantity`}
                hitSlop={10}
                onPress={(e) => { e.stopPropagation(); setQty(p.id, -1); }}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={14} color={c.bg} />
              </Pressable>
              <Text style={[styles.stepQty, { color: c.bg }]}>{qty}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Increase ${p.name} quantity`}
                hitSlop={10}
                onPress={(e) => { e.stopPropagation(); setQty(p.id, 1); }}
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={14} color={c.bg} />
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 9,
    gap: 8,
  },
  imgWrap: {
    borderRadius: 14,
    aspectRatio: 1.05,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    position: "relative",
    padding: 6,
  },
  img: { width: "100%", height: "100%" },
  badge: {
    position: "absolute",
    top: 7,
    left: 7,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  badgeT: { fontSize: 9.5, fontWeight: "800", color: "#111", letterSpacing: 0.2 },
  heart: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  heartBtn: { flex: 1, alignItems: "center", justifyContent: "center" },
  body: { paddingHorizontal: 2, gap: 3 },
  subMeta: { fontSize: 10.5, fontWeight: "600" },
  name: { fontWeight: "600", fontSize: 13, lineHeight: 17.5, minHeight: 35 },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginTop: 4,
  },
  price: { fontWeight: "700", fontSize: 14.5, letterSpacing: -0.2 },
  strike: { fontSize: 10.5, textDecorationLine: "line-through" },
  excl: { fontSize: 10.5 },
  add: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    padding: 2,
  },
  stepBtn: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  stepQty: { fontSize: 12, fontWeight: "800", minWidth: 16, textAlign: "center" },
});
