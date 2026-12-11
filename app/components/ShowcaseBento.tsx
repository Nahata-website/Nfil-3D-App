import { useEffect, useRef } from "react";
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image as ExpoImage } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useColors, useIsDark } from "../lib/theme";
import LiquidGlass from "./LiquidGlass";
import type { Product } from "./ProductCard";

const SPOOL_PNG = require("../assets/welcome/spool.png");
const PRINTER_PNG = require("../assets/welcome/printer.png");
const TROPHY_PNG = require("../assets/welcome/trophy.png");
const MODEL_PNG = require("../assets/welcome/model.png");
const PENS_STUDIO = require("../assets/banners/login-pens-studio.webp");
const BENTO_OFF42 = require("../assets/banners/bento-off42.webp");
const BENTO_3DPEN = require("../assets/banners/bento-3dpen.webp");
const BENTO_NSERIES = require("../assets/banners/bento-nseries.webp");
const BENTO_HSPLA = require("../assets/banners/bento-hspla.webp");

const QUICK_PRIMARY = [
  { label: "Filaments", icon: "color-filter-outline" as const, route: "/shop?cat=filament", tint: "#FF521B" },
  { label: "Printers", icon: "print-outline" as const, route: "/shop?cat=printer", tint: "#3B82F6" },
  { label: "3D Pens", icon: "brush-outline" as const, route: "/shop?cat=pen", tint: "#A855F7" },
  { label: "Models", icon: "cube-outline" as const, route: "/shop?cat=model", tint: "#10B981" },
];

const TOP_MATERIALS = [
  { label: "PLA+", match: "pla+", tint: "#FF521B", route: "/shop?cat=filament", fallback: SPOOL_PNG },
  { label: "PETG", match: "petg", tint: "#3B82F6", route: "/shop?cat=filament", fallback: SPOOL_PNG },
  { label: "TPU", match: "tpu", tint: "#10B981", route: "/shop?cat=filament", fallback: SPOOL_PNG },
  { label: "ABS+", match: "abs", tint: "#F59E0B", route: "/shop?cat=filament", fallback: SPOOL_PNG },
  { label: "Nylon", match: "nylon", tint: "#8E4EC6", route: "/shop?cat=filament", fallback: SPOOL_PNG },
  { label: "ASA", match: "asa", tint: "#EC4899", route: "/shop?cat=filament", fallback: SPOOL_PNG },
  { label: "rPLA", match: "rpla", tint: "#12A594", route: "/shop?cat=filament", fallback: SPOOL_PNG },
  { label: "N1/N2", match: "n1", tint: "#3B82F6", route: "/shop?cat=printer", fallback: PRINTER_PNG },
  { label: "3D Pen", match: "3d pen", tint: "#D6409F", route: "/shop?cat=pen", fallback: PENS_STUDIO },
  { label: "STLs", match: "__model__", tint: "#06B6D4", route: "/shop?cat=model", fallback: MODEL_PNG },
];

const TOP_DEAL_CARDS = [
  {
    badge: "Up to 42%",
    subBadge: "Off Spools",
    brand: "NFIL3D Filaments",
    desc: "HS PLA+ & Matte bundles",
    tint: "#FF521B",
    bg: "#19151C",
    img: SPOOL_PNG,
    route: "/shop?cat=filament",
  },
  {
    badge: "Free",
    subBadge: "Express",
    brand: "N1 & N2 Printers",
    desc: "Orders ₹1,999+ ship free",
    tint: "#3B82F6",
    bg: "#121822",
    img: PRINTER_PNG,
    route: "/shop?cat=printer",
  },
  {
    badge: "Win",
    subBadge: "₹1.1L Pool",
    brand: "Print Challenge",
    desc: "Submit STL & reel entries",
    tint: "#F59E0B",
    bg: "#1B1710",
    img: TROPHY_PNG,
    route: "/(tabs)/community",
  },
];

export default function ShowcaseBento({
  products = [],
}: {
  products?: Product[];
}) {
  const c = useColors();
  const dark = useIsDark();
  const router = useRouter();

  const textAnim = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    Animated.stagger(
      110,
      textAnim.map((v) =>
        Animated.timing(v, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      )
    ).start();
  }, [textAnim]);

  const animStyle = (i: number) => ({
    opacity: textAnim[i],
    transform: [
      { translateY: textAnim[i].interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
    ],
  });

  const findNfilImg = (needle: string) => {
    if (needle === "__model__") return null;
    const hit =
      products.find((p: any) => p.image_url && /nfil3d/i.test(p.name) && p.name.toLowerCase().includes(needle)) ??
      products.find((p: any) => p.image_url && p.name.toLowerCase().includes(needle));
    return hit?.image_url ? { uri: hit.image_url } : null;
  };

  return (
    <View style={{ gap: 22 }}>
      {/* 1. Clean 4-Column Quick Actions (no 3 dots, larger SVG icons) */}
      <LiquidGlass variant="clear" style={st.quickCard}>
        <View style={st.qRow}>
          {QUICK_PRIMARY.map((item) => (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              onPress={() => router.push(item.route as any)}
              style={({ pressed }) => [st.qTile, pressed && { transform: [{ scale: 0.94 }], opacity: 0.88 }]}
            >
              <View style={[st.qIconBox, { backgroundColor: `${item.tint}1A` }]}>
                <Ionicons name={item.icon} size={23} color={item.tint} />
              </View>
              <Text numberOfLines={1} style={[st.qLbl, { color: c.label }]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </LiquidGlass>

      {/* 2. Multi-Column 5×2 Top Materials Circle Grid with Real Material Images */}
      <View style={{ gap: 12 }}>
        <View style={st.secHd}>
          <Text style={[st.secTitle, { color: c.label }]}>Top Materials</Text>
          <Pressable onPress={() => router.push("/shop" as any)} hitSlop={8}>
            <Text style={{ color: c.label2, fontSize: 12.5, fontWeight: "600" }}>See All</Text>
          </Pressable>
        </View>
        <View style={st.matGrid}>
          {TOP_MATERIALS.map((m) => {
            const imgSrc = findNfilImg(m.match) ?? m.fallback;
            return (
              <Pressable
                key={m.label}
                accessibilityRole="button"
                onPress={() => router.push(m.route as any)}
                style={({ pressed }) => [st.matItem, pressed && { transform: [{ scale: 0.94 }], opacity: 0.88 }]}
              >
                <View
                  style={[
                    st.matCircle,
                    {
                      backgroundColor: "#FFFFFF",
                      borderColor: `${m.tint}66`,
                      padding: m.label === "3D Pen" ? 0 : 5,
                    },
                  ]}
                >
                  <ExpoImage
                    source={imgSrc}
                    style={st.matImg}
                    contentFit={m.label === "3D Pen" ? "cover" : "contain"}
                  />
                </View>
                <Text numberOfLines={1} style={[st.matLbl, { color: c.label }]}>{m.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 3. Staggered 2-Column Asymmetric Product Deals Bento (Dissolve Fade + Zero Object Overlap) */}
      <View style={st.masonryRow}>
        {/* Left Column: Tall (192) + Short (132) */}
        <View style={st.masonryCol}>
          <Pressable
            onPress={() => router.push("/shop?cat=filament" as any)}
            style={({ pressed }) => [st.mCard, { height: 192, backgroundColor: "#FAF7F2" }, pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 }]}
          >
            <ExpoImage
              source={BENTO_OFF42}
              style={[StyleSheet.absoluteFill, { top: 44 }]}
              contentFit="cover"
              contentPosition="bottom"
            />
            <View pointerEvents="none" style={st.dissolveLightTop} />
            <Animated.View style={[st.mTopPad, animStyle(0)]}>
              <Text style={st.mDarkKicker}>OFF <Text style={st.mDarkBig}>42%</Text></Text>
              <Text style={st.mDarkSub}>This is the season to print.</Text>
            </Animated.View>
          </Pressable>

          <Pressable
            onPress={() => router.push("/shop?cat=filament" as any)}
            style={({ pressed }) => [st.mCard, { height: 132, backgroundColor: "#141418" }, pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 }]}
          >
            <ExpoImage
              source={BENTO_HSPLA}
              style={[StyleSheet.absoluteFill, { left: 36 }]}
              contentFit="cover"
              contentPosition="right"
            />
            <View pointerEvents="none" style={st.dissolveDarkLeft} />
            <Animated.View style={[st.mTopPad, { paddingLeft: 14, maxWidth: "62%" }, animStyle(2)]}>
              <Text style={st.mLightKicker}>Discover NFIL3D</Text>
              <Text style={st.mLightTitle}>{"HS PLA+\nSpools"}</Text>
            </Animated.View>
          </Pressable>
        </View>

        {/* Right Column: Short (132) + Tall (192) */}
        <View style={st.masonryCol}>
          <Pressable
            onPress={() => router.push("/shop?cat=pen" as any)}
            style={({ pressed }) => [st.mCard, { height: 132, backgroundColor: "#FAF7F2" }, pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 }]}
          >
            <ExpoImage
              source={BENTO_3DPEN}
              style={[StyleSheet.absoluteFill, { top: 8 }]}
              contentFit="contain"
              contentPosition="bottom right"
            />
            <Animated.View style={[st.mTopPad, animStyle(1)]}>
              <Text style={st.mDarkKickerSmall}>Hot deal on</Text>
              <Text style={st.mDarkTitle}>3D Pens</Text>
            </Animated.View>
          </Pressable>

          <Pressable
            onPress={() => router.push("/shop?cat=printer" as any)}
            style={({ pressed }) => [st.mCard, { height: 192, backgroundColor: "#FAF7F2" }, pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 }]}
          >
            <ExpoImage
              source={BENTO_NSERIES}
              style={[StyleSheet.absoluteFill, { top: 44 }]}
              contentFit="contain"
              contentPosition="bottom"
            />
            <Animated.View style={[st.mTopPad, animStyle(3)]}>
              <Text style={st.mDarkTitle}>N Series</Text>
              <Text style={st.mDarkBoldSub}>MINI N, N1 &amp; N2</Text>
              <Text style={st.mDarkSub}>Explore 3D Printers</Text>
            </Animated.View>
          </Pressable>
        </View>
      </View>

      {/* 4. Horizontal "Top Deal" Showcase Cards (Text-Free Studio Cutouts) */}
      <View style={{ gap: 12 }}>
        <View style={st.secHd}>
          <Text style={[st.secTitle, { color: c.label }]}>Top Deal</Text>
          <Pressable onPress={() => router.push("/shop" as any)} hitSlop={8}>
            <Text style={{ color: c.label2, fontSize: 12.5, fontWeight: "600" }}>See All</Text>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingRight: 4, paddingVertical: 6 }}
        >
          {TOP_DEAL_CARDS.map((d) => (
            <Pressable
              key={d.brand}
              onPress={() => router.push(d.route as any)}
              style={({ pressed }) => [st.dealWrap, pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 }]}
            >
              <View style={[st.dealImgBox, { backgroundColor: d.bg }]}>
                <Image source={d.img} style={st.dealCutout} resizeMode="contain" />
                <View style={st.dealBadgePos}>
                  <Text style={st.dealSmall}>{d.badge}</Text>
                  <Text style={st.dealBig}>{d.subBadge}</Text>
                </View>
              </View>
              <View style={st.dealMeta}>
                <View style={[st.dealDot, { backgroundColor: d.tint }]}>
                  <Ionicons name="sparkles" size={11} color="#FFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[st.dealBrand, { color: c.label }]}>{d.brand}</Text>
                  <Text numberOfLines={1} style={[st.dealDesc, { color: c.label2 }]}>{d.desc}</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* 5. Soft Tinted Promo Card with 3D PNG Cutout */}
      <Pressable
        onPress={() => router.push("/shop" as any)}
        style={({ pressed }) => [
          st.promoCard,
          {
            backgroundColor: dark ? "#161622" : "#F1EEFC",
            borderColor: dark ? "rgba(255,255,255,0.10)" : "rgba(109,40,217,0.12)",
          },
          pressed && { transform: [{ scale: 0.97 }], opacity: 0.92 },
        ]}
      >
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[st.promoTitle, { color: c.label }]}>{"Bundle & save\non 3+ spools"}</Text>
          <Text style={[st.promoSub, { color: c.label2 }]}>
            Mix NFIL3D PLA+, PETG &amp; 3D Pens with free express shipping.
          </Text>
          <View style={[st.promoBtn, { backgroundColor: dark ? "#F7D347" : "#141418" }]}>
            <Text style={[st.promoBtnT, { color: dark ? "#141418" : "#FFFFFF" }]}>Shop Now</Text>
          </View>
        </View>
        <Image source={SPOOL_PNG} style={st.promoPng} resizeMode="contain" />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  quickCard: {
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  qRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  qTile: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  qIconBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  qLbl: {
    fontSize: 11,
    fontWeight: "600",
  },
  secHd: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  secTitle: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  matGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 16,
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  matItem: {
    width: "20%",
    alignItems: "center",
    gap: 7,
  },
  matCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  matImg: {
    width: "100%",
    height: "100%",
  },
  matLbl: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  masonryRow: {
    flexDirection: "row",
    gap: 10,
  },
  masonryCol: {
    flex: 1,
    gap: 10,
  },
  mCard: {
    borderRadius: 18,
    overflow: "hidden",
  },
  dissolveLightTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 76,
    backgroundColor: "rgba(250,247,242,0.88)",
    ...(typeof window !== "undefined" ? ({ backgroundImage: "linear-gradient(180deg, #FAF7F2 0%, rgba(250,247,242,0.92) 55%, rgba(250,247,242,0) 100%)", backgroundColor: "transparent" } as any) : null),
  },
  dissolveDarkLeft: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: "66%",
    backgroundColor: "rgba(20,20,24,0.86)",
    ...(typeof window !== "undefined" ? ({ backgroundImage: "linear-gradient(90deg, #141418 0%, rgba(20,20,24,0.92) 55%, rgba(20,20,24,0) 100%)", backgroundColor: "transparent" } as any) : null),
  },
  mTopPad: {
    padding: 13,
    gap: 1,
  },
  mDarkKicker: {
    color: "#141418",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  mDarkBig: {
    color: "#141418",
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.6,
  },
  mDarkKickerSmall: {
    color: "#141418",
    fontSize: 11,
    fontWeight: "700",
  },
  mDarkTitle: {
    color: "#141418",
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: -0.4,
    lineHeight: 20,
  },
  mDarkBoldSub: {
    color: "#141418",
    fontSize: 11.5,
    fontWeight: "800",
  },
  mDarkSub: {
    color: "rgba(20,20,24,0.72)",
    fontSize: 10.5,
    fontWeight: "600",
  },
  mLightKicker: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 2,
  },
  mLightTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 18,
    letterSpacing: -0.3,
  },
  mScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10,10,14,0.46)",
  },
  mScrimSoft: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10,10,14,0.22)",
  },
  printerCutout: {
    position: "absolute",
    right: -10,
    bottom: -6,
    width: 126,
    height: 126,
  },
  mInner: {
    flex: 1,
    padding: 14,
    justifyContent: "space-between",
  },
  mKicker: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 9.5,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  mBig: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  mTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 16.5,
  },
  mSubTitle: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
    lineHeight: 16,
  },
  dealWrap: {
    width: 214,
    gap: 8,
  },
  dealImgBox: {
    height: 120,
    borderRadius: 18,
    overflow: "hidden",
  },
  dealCutout: {
    position: "absolute",
    right: 6,
    top: 10,
    width: 102,
    height: 102,
  },
  dealBadgePos: {
    position: "absolute",
    left: 14,
    bottom: 13,
  },
  dealSmall: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 10.5,
    fontWeight: "600",
  },
  dealBig: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  dealMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 2,
  },
  dealDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  dealBrand: {
    fontSize: 12,
    fontWeight: "700",
  },
  dealDesc: {
    fontSize: 10.5,
  },
  promoCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  promoTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    lineHeight: 20,
    letterSpacing: -0.3,
  },
  promoSub: {
    fontSize: 11,
    lineHeight: 15,
  },
  promoBtn: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    marginTop: 4,
  },
  promoBtnT: {
    fontSize: 11.5,
    fontWeight: "800",
  },
  promoPng: {
    width: 92,
    height: 92,
  },
});
