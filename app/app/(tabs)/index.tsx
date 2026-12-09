import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, View, Text, ScrollView, Pressable, StyleSheet, ActivityIndicator, Platform, Linking, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Path } from "react-native-svg";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchCatalog } from "../../lib/catalog";
import { supabase } from "../../lib/supabase";
import { useStore, cartCount, exSubtotal } from "../../lib/store";
import { inr } from "../../lib/supabase";
import LiquidGlass from "../../components/LiquidGlass";
import { useColors } from "../../lib/theme";
import { useLayout } from "../../lib/layout";
import Header, { HEADER_H } from "../../components/Header";
import { HomeSkeleton } from "../../components/Skeleton";
import HeroCarousel from "../../components/HeroCarousel";
import ProductCard, { Product } from "../../components/ProductCard";
import Reveal from "../../components/Reveal";
import GlowGoButton from "../../components/GlowGoButton";
import { HERO, LOGIN_SLIDES, QUIZ } from "../../components/banners";

const CATS: { label: string; icon: any; route: string; tint: string }[] = [
  { label: "Filaments", icon: "color-filter-outline", route: "/shop?cat=filament", tint: "#FF521B" },
  { label: "Printers", icon: "print-outline", route: "/shop?cat=printer", tint: "#3B82F6" },
  { label: "3D Pens", icon: "brush-outline", route: "/shop?cat=pen", tint: "#A855F7" },
  { label: "Models", icon: "cube-outline", route: "/(tabs)/models", tint: "#10B981" },
  { label: "Calculator", icon: "calculator-outline", route: "/filament-calculator", tint: "#F59E0B" },
  { label: "Guide", icon: "flame-outline", route: "/filament-guide", tint: "#EC4899" },
  { label: "Saved", icon: "heart-outline", route: "/saved", tint: "#EF4444" },
  { label: "Support", icon: "help-buoy-outline", route: "/support", tint: "#06B6D4" },
];

const LIVE_CARDS = [
  {
    key: "comp",
    tag: "LIVE NOW",
    title: "Print India Challenge",
    sub: "₹1,10,100 prizes · #NFil3DPIC2026 · 50% Judges + 50% Vote",
    cta: "Join challenge →",
    bg: "#FF521B",
    overlay: "rgba(180, 40, 8, 0.86)",
    image: HERO.printers.dark,
    fg: "#FFFFFF",
    subFg: "rgba(255,255,255,0.94)",
    icon: "trophy-outline" as const,
    route: "/(tabs)/community",
  },
  {
    key: "winners",
    tag: "WINNERS",
    title: "Quiz & Print Winners",
    sub: "Weekly winners announced · Score 5/5 to enter",
    cta: "Play & win →",
    bg: "#14120B",
    overlay: "rgba(14, 14, 18, 0.88)",
    image: QUIZ.dark,
    fg: "#F7D347",
    subFg: "rgba(255,255,255,0.92)",
    icon: "ribbon-outline" as const,
    route: "/quiz",
  },
  {
    key: "insta",
    tag: "INSTAGRAM",
    title: "Follow @nfil3d",
    sub: "Daily reels, giveaways & community showcases",
    cta: "Open Instagram →",
    bg: "#D6409F",
    overlay: "rgba(136, 22, 95, 0.86)",
    image: LOGIN_SLIDES[0].image,
    fg: "#FFFFFF",
    subFg: "rgba(255,255,255,0.94)",
    icon: "logo-instagram" as const,
    url: "https://www.instagram.com/nfil3d/",
  },
  {
    key: "activity",
    tag: "LIVE ACTIVITY",
    title: "Print Guides & STL Drops",
    sub: "Fresh 3D models & calibration tips updated weekly",
    cta: "Explore now →",
    bg: "#141B2D",
    overlay: "rgba(15, 23, 42, 0.88)",
    image: HERO.design.dark,
    fg: "#FFFFFF",
    subFg: "rgba(255,255,255,0.90)",
    icon: "pulse-outline" as const,
    route: "/(tabs)/learn",
  },
];

export default function Home() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isTablet, contentW, px, tileW, gridGap } = useLayout();
  const inCart = useStore(cartCount);
  const cartSub = useStore(exSubtotal);
  const cardW = isTablet ? 188 : Math.min(164, Math.max(136, Math.round((contentW - px * 2 - 12) * 0.44)));
  const [selectedCat, setSelectedCat] = useState<"filament" | "printer">("filament");
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [liveIdx, setLiveIdx] = useState(0);
  const liveScrollRef = useRef<ScrollView>(null);
  const livePausedRef = useRef(false);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const coinSpin = useRef(new Animated.Value(0)).current;
  const coinScale = useRef(new Animated.Value(0.65)).current;

  useFocusEffect(
    useCallback(() => {
      coinSpin.setValue(0);
      coinScale.setValue(0.65);
      Animated.parallel([
        Animated.timing(coinSpin, {
          toValue: 1,
          duration: 850,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.spring(coinScale, { toValue: 1.15, friction: 4, tension: 200, useNativeDriver: true }),
          Animated.spring(coinScale, { toValue: 1, friction: 6, tension: 160, useNativeDriver: true }),
        ]),
      ]).start();
    }, [coinSpin, coinScale])
  );

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  useEffect(() => {
    const t = setInterval(() => {
      if (livePausedRef.current) return;
      setLiveIdx((prev) => {
        const next = (prev + 1) % LIVE_CARDS.length;
        liveScrollRef.current?.scrollTo({ x: next * 254, animated: true });
        return next;
      });
    }, 4000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let alive = true;
    fetchCatalog((cached) => {
      if (!alive) return;
      setProducts(cached.products);
      setStock(cached.stock);
      setLoading(false);
    }).then((fresh) => {
      if (!alive) return;
      setProducts(fresh.products);
      setStock(fresh.stock);
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const topSelling = products
    .filter((p: any) => ["filament", "printer", "pen"].includes(p.category) && p.price > 0)
    .map((p: any) => {
      const n = p.name.toLowerCase();
      let score = 0;
      if ((stock[p.id] ?? 0) > 0) score += 100;
      if (/\b(n1|n2|mini-n)\b/.test(n)) score += 60;
      if (n.includes("bright rainbow") || n.includes("turbo-finish") || n.includes("matte hs pla+")) score += 50;
      if (n.includes("nfil3d") && (n.includes("pen kit") || n.includes("51pcs") || n.includes("41pcs") || n.includes("21pcs"))) score += 40;
      if (n.includes("nfil3d")) score += 20;
      if (p.regular_price && p.regular_price > p.price) score += 10;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.p);

  const deals = products.filter((p: any) => ["filament", "printer", "pen"].includes(p.category) && p.regular_price && p.regular_price > p.price).slice(0, 6);
  const filaments = products
    .filter((p: any) => p.category === "filament" && p.price > 0)
    .sort((a: any, b: any) => ((stock[b.id] ?? 0) > 0 ? 1 : 0) - ((stock[a.id] ?? 0) > 0 ? 1 : 0))
    .slice(0, 6);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      {loading ? (
        <HomeSkeleton topPad={insets.top + HEADER_H + 14} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 14, paddingHorizontal: px, paddingBottom: 96, gap: 24, maxWidth: contentW, width: "100%", alignSelf: "center" }}
        >
          <View style={isTablet ? { flexDirection: "row", alignItems: "flex-start", gap: 18 } : { gap: 24 }}>
            <Reveal delay={0}>
              <HeroCarousel />
            </Reveal>

            {/* Apple-style Liquid Glass Quick-Action Scroller */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.glassScroller}
            >
              {CATS.map((item) => (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => router.push(item.route as any)}
                  style={({ pressed }) => [styles.glassTileWrap, pressed && { transform: [{ scale: 0.92 }] }]}
                >
                  <LiquidGlass variant="clear" style={styles.glassTile}>
                    <View style={[styles.glassIconGlow, { backgroundColor: `${item.tint}22` }]}>
                      <Ionicons name={item.icon} size={22} color={item.tint} />
                    </View>
                  </LiquidGlass>
                  <Text numberOfLines={1} style={[styles.glassTileLbl, { color: c.label }]}>{item.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={isTablet ? { flex: 1, minWidth: 0, gap: 16 } : { gap: 24 }}>
              <Reveal delay={70}>
                <View style={styles.bentoRow}>
            {/* Left Vibrant Orange-Red Plan Card with dashed inner pills */}
            <View style={[styles.bentoTall, { backgroundColor: "#FF521B" }]}>
              <View style={styles.bentoHead}>
                <Text style={styles.bentoPlanTitle}>{"Print\nCatalog"}</Text>
                <Pressable
                  onPress={() => router.push({ pathname: "/shop", params: { cat: "filament" } })}
                  style={({ pressed }) => [styles.bentoIconCircle, pressed && { transform: [{ scale: 0.9 }] }]}
                >
                  <Ionicons name="color-filter-outline" size={18} color="#fff" />
                </Pressable>
              </View>

              <View style={{ gap: 7 }}>
                <Pressable
                  style={({ pressed }) => [
                    styles.dashedPill,
                    selectedCat === "filament" && styles.dashedPillOn,
                    pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 },
                  ]}
                  onPress={() => {
                    setSelectedCat("filament");
                    router.push({ pathname: "/shop", params: { cat: "filament" } });
                  }}
                >
                  <View style={selectedCat === "filament" ? styles.checkDot : styles.ringDot}>
                    {selectedCat === "filament" && <Ionicons name="checkmark" size={12} color="#FF521B" />}
                  </View>
                  <Text style={styles.dashedTitle}>Filaments</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.dashedPill,
                    selectedCat === "printer" && styles.dashedPillOn,
                    pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 },
                  ]}
                  onPress={() => {
                    setSelectedCat("printer");
                    router.push({ pathname: "/shop", params: { cat: "printer" } });
                  }}
                >
                  <View style={selectedCat === "printer" ? styles.checkDot : styles.ringDot}>
                    {selectedCat === "printer" && <Ionicons name="checkmark" size={12} color="#FF521B" />}
                  </View>
                  <Text style={styles.dashedTitle}>3D Printers</Text>
                </Pressable>
              </View>
            </View>

            {/* Right Periwinkle-Lavender Action Card with interactive Start pill */}
            <View style={[styles.bentoTall, { backgroundColor: "#A6B9FF" }]}>
              <Text style={styles.periTitle}>{"3D Pens &\nSTL Models"}</Text>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Start exploring 3D Pens"
                onPress={() => router.push({ pathname: "/shop", params: { cat: "pen" } })}
                style={({ pressed }) => [
                  styles.startPill,
                  pressed && { transform: [{ scale: 0.96 }], backgroundColor: "#F7D347" },
                ]}
              >
                {({ pressed }) => (
                  <>
                    <Text style={styles.startText}>Start</Text>
                    <View style={[styles.startCircle, pressed && { transform: [{ translateX: 3 }] }]}>
                      <Ionicons name="play" size={14} color="#FFFFFF" />
                    </View>
                  </>
                )}
              </Pressable>
            </View>
          </View>
          </Reveal>

          {/* Full-width Crisp White Pill Card */}
          <View style={{ gap: 12 }}>
          <Reveal delay={140}>
          <Pressable
            style={({ pressed }) => [
              styles.progressCard,
              { backgroundColor: c.card, borderColor: c.sep },
              pressed && { transform: [{ scale: 0.98 }], opacity: 0.94 },
            ]}
            onPress={() => router.push("/quiz" as any)}
          >
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.progressTitle, { color: c.label }]}>Filament Quiz</Text>
              <Text numberOfLines={1} style={[styles.progressSub, { color: c.label2 }]}>5 questions · Earn rewards</Text>
            </View>
            <GlowGoButton label="Go" />
          </Pressable>
          </Reveal>

          {/* Complementary Challenge Pill Card below Filament Quiz */}
          <Reveal delay={175}>
          <Pressable
            style={({ pressed }) => [
              styles.progressCard,
              { backgroundColor: c.card, borderColor: c.sep },
              pressed && { transform: [{ scale: 0.98 }], opacity: 0.94 },
            ]}
            onPress={() => router.push("/(tabs)/community" as any)}
          >
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.progressTitle, { color: c.label }]}>Print India Challenge</Text>
              <Text numberOfLines={1} style={[styles.progressSub, { color: c.label2 }]}>₹1,10,100 prizes · #NFil3DPIC2026</Text>
            </View>
            <View style={styles.joinPill}>
              <Text style={styles.joinPillT}>Join</Text>
              <Ionicons name="arrow-forward" size={14} color="#141418" />
            </View>
          </Pressable>
          </Reveal>

          {inCart > 0 && (
            <Pressable
              onPress={() => router.push("/cart")}
              style={({ pressed }) => [
                styles.liveActivityCard,
                { borderColor: "rgba(255,255,255,0.14)" },
                pressed && { transform: [{ scale: 0.98 }], opacity: 0.94 },
              ]}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={styles.laTag}>LIVE CART · {inCart} {inCart === 1 ? "ITEM" : "ITEMS"}</Text>
                <Text style={styles.laEta}>{cartSub >= 1999 ? "FREE EXPRESS ✓" : `${inr(Math.max(0, 1999 - cartSub))} to Express`}</Text>
              </View>
              <View style={styles.laTrack}>
                <View style={[styles.laFill, { width: `${Math.min(100, Math.round((cartSub / 1999) * 100))}%`, backgroundColor: cartSub >= 1999 ? "#10B981" : "#F7D347" }]} />
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={styles.laSub}>Subtotal {inr(cartSub)} (excl. GST)</Text>
                <View style={styles.laBtn}>
                  <Text style={styles.laBtnT}>Checkout →</Text>
                </View>
              </View>
            </Pressable>
          )}
          </View>
            </View>
          </View>

          {topSelling.length > 0 && (
            <Reveal delay={210}>
            <Section title="Top Selling" onMore={() => router.push("/shop")} c={c}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 4 }}>
                {topSelling.map((p) => (
                  <View key={p.id} style={{ width: cardW }}>
                    <ProductCard p={p} stock={stock[p.id]} />
                  </View>
                ))}
              </ScrollView>
            </Section>
            </Reveal>
          )}

          {deals.length > 0 && (
            <Reveal delay={280}>
            <Section title="Best deals" onMore={() => router.push("/shop")} c={c}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 4 }}>
                {deals.map((p) => (
                  <View key={p.id} style={{ width: cardW }}>
                    <ProductCard p={p} stock={stock[p.id]} />
                  </View>
                ))}
              </ScrollView>
            </Section>
            </Reveal>
          )}

          <Reveal delay={320}>
            <View style={{ gap: 14 }}>
              <View style={styles.secHd}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={[styles.secTitle, { color: c.label }]}>Live &amp; Community</Text>
                  <View style={styles.liveBadge}>
                    <View style={styles.liveDotWrap}>
                      <Animated.View
                        style={[
                          styles.livePulseRing,
                          {
                            opacity: pulseAnim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.85, 0.5, 0] }),
                            transform: [
                              { scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 2.5] }) },
                            ],
                          },
                        ]}
                      />
                      <View style={styles.liveDot} />
                    </View>
                    <Text style={styles.liveT}>LIVE</Text>
                  </View>
                </View>
                <Pressable onPress={() => router.push("/(tabs)/community" as any)} hitSlop={8}>
                  <Text style={{ color: c.label2, fontWeight: "600", fontSize: 14 }}>See all</Text>
                </Pressable>
              </View>
              <ScrollView
                ref={liveScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                onTouchStart={() => {
                  livePausedRef.current = true;
                }}
                onScrollBeginDrag={() => {
                  livePausedRef.current = true;
                }}
                onMomentumScrollEnd={(e) => {
                  const i = Math.round(e.nativeEvent.contentOffset.x / 254);
                  setLiveIdx(Math.max(0, Math.min(LIVE_CARDS.length - 1, i)));
                  setTimeout(() => {
                    livePausedRef.current = false;
                  }, 2000);
                }}
                contentContainerStyle={{ gap: 12, paddingRight: 4 }}
              >
                {LIVE_CARDS.map((item) => (
                  <Pressable
                    key={item.key}
                    style={({ pressed }) => [
                      styles.liveCard,
                      { backgroundColor: item.bg },
                      pressed && { transform: [{ scale: 0.97 }], opacity: 0.92 },
                    ]}
                    onPress={() => {
                      if (item.url) void Linking.openURL(item.url);
                      else if (item.route) router.push(item.route as any);
                    }}
                  >
                    <Image source={item.image} style={[StyleSheet.absoluteFillObject, { opacity: 0.25 }]} contentFit="cover" />
                    <View style={[StyleSheet.absoluteFillObject, { backgroundColor: item.overlay }]} />
                    <View style={styles.liveTop}>
                      <View style={styles.livePill}>
                        <Text style={styles.livePillT}>{item.tag}</Text>
                      </View>
                      <Ionicons name={item.icon} size={20} color={item.fg} />
                    </View>
                    <View style={{ gap: 4 }}>
                      <Text style={[styles.liveTitle, { color: item.fg }]}>{item.title}</Text>
                      <Text numberOfLines={2} style={[styles.liveSub, { color: item.subFg }]}>{item.sub}</Text>
                    </View>
                    <Text style={[styles.liveCta, { color: item.fg }]}>{item.cta}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View style={styles.liveDotsRow}>
                {LIVE_CARDS.map((card, i) => (
                  <Pressable
                    key={card.key}
                    onPress={() => {
                      setLiveIdx(i);
                      liveScrollRef.current?.scrollTo({ x: i * 254, animated: true });
                    }}
                    style={[
                      styles.liveScrollDot,
                      {
                        width: liveIdx === i ? 16 : 6,
                        backgroundColor: liveIdx === i ? "#FF521B" : c.sep,
                      },
                    ]}
                  />
                ))}
              </View>
            </View>
          </Reveal>

          <Reveal delay={360}>
          <Section title="Popular filaments" onMore={() => router.push("/shop")} c={c}>
            <View style={[styles.grid, { gap: gridGap, justifyContent: "flex-start" }]}>
              {filaments.map((p) => (
                <View key={p.id} style={{ width: tileW }}>
                  <ProductCard p={p} stock={stock[p.id]} />
                </View>
              ))}
            </View>
          </Section>
          </Reveal>
        </ScrollView>
      )}
    </View>
  );
}

function Section({ title, onMore, c, children }: any) {
  return (
    <View style={{ gap: 14 }}>
      <View style={styles.secHd}>
        <Text style={[styles.secTitle, { color: c.label }]}>{title}</Text>
        <Pressable onPress={onMore} hitSlop={8}>
          <Text style={{ color: c.label2, fontWeight: "600", fontSize: 14 }}>See all</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  glassScroller: { gap: 12, paddingVertical: 2, paddingRight: 4 },
  glassTileWrap: { alignItems: "center", gap: 6, width: 64 },
  glassTile: { width: 58, height: 58, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  glassIconGlow: { width: 38, height: 38, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  glassTileLbl: { fontSize: 11.5, fontWeight: "600", textAlign: "center" },
  cats: { flexDirection: "row", gap: 10 },
  cat: { flex: 1, alignItems: "center", gap: 8 },
  catIcon: {
    width: 56, height: 56, borderRadius: 17, alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
  catLabel: { fontSize: 12, fontWeight: "600" },
  secHd: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  secTitle: { fontSize: 18.5, fontWeight: "700", letterSpacing: -0.3 },
  bentoRow: { flexDirection: "row", gap: 12 },
  bentoTall: { flex: 1, borderRadius: 24, padding: 13, justifyContent: "space-between", minHeight: 154, gap: 10 },
  bentoHead: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
  bentoPlanTitle: { fontSize: 17, fontWeight: "700", lineHeight: 20, color: "#FFFFFF", letterSpacing: -0.3 },
  bentoIconCircle: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center", justifyContent: "center",
  },
  dashedPill: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.5)",
    backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 16, paddingHorizontal: 10, paddingVertical: 7,
  },
  dashedPillOn: {
    borderStyle: "solid",
    borderColor: "#FFFFFF",
    backgroundColor: "rgba(255,255,255,0.24)",
  },
  checkDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  ringDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.75)" },
  dashedTitle: { fontSize: 12.5, fontWeight: "700", color: "#FFFFFF" },
  periTitle: { fontSize: 19, fontWeight: "700", lineHeight: 23, letterSpacing: -0.4, color: "#111114" },
  startPill: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "#FFFFFF", borderRadius: 999, height: 42, paddingLeft: 16, paddingRight: 4,
  },
  startText: { fontSize: 13.5, fontWeight: "700", color: "#111114" },
  startCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#111114", alignItems: "center", justifyContent: "center" },
  progressCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "#FFFFFF", borderRadius: 24, paddingHorizontal: 18, paddingVertical: 15, borderWidth: StyleSheet.hairlineWidth,
  },
  liveActivityCard: {
    backgroundColor: "#000000", borderRadius: 24, paddingHorizontal: 18, paddingVertical: 14, borderWidth: 1, gap: 10,
  },
  laTag: { color: "#10B981", fontSize: 10.5, fontWeight: "800", letterSpacing: 0.6 },
  laEta: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontWeight: "700", fontVariant: ["tabular-nums"] },
  laTrack: { height: 6, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.14)", overflow: "hidden" },
  laFill: { height: "100%", borderRadius: 999 },
  laSub: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "700", fontVariant: ["tabular-nums"] },
  laBtn: { backgroundColor: "#F7D347", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  laBtnT: { color: "#111", fontSize: 12, fontWeight: "800" },
  progressIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#FF521B", alignItems: "center", justifyContent: "center" },
  progressTitle: { fontSize: 16.5, fontWeight: "700", color: "#111114", letterSpacing: -0.3 },
  progressSub: { fontSize: 12.5, color: "#6C6C70", fontWeight: "500" },
  ringBadge: {
    width: 48, height: 48, borderRadius: 24, borderWidth: 3.5, borderColor: "#FF521B",
    alignItems: "center", justifyContent: "center",
  },
  ringBadgeT: { fontSize: 12, fontWeight: "800", color: "#111114" },
  joinPill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "#F7D347", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10,
  },
  joinPillT: { fontSize: 13, fontWeight: "800", color: "#141418" },
  liveBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(255,82,27,0.14)", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4,
  },
  liveDotWrap: { width: 10, height: 10, alignItems: "center", justifyContent: "center" },
  livePulseRing: {
    position: "absolute", width: 8, height: 8, borderRadius: 4, backgroundColor: "#FF521B",
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FF521B" },
  liveT: { fontSize: 10, fontWeight: "800", color: "#FF521B", letterSpacing: 0.5 },
  liveCard: {
    width: 242, borderRadius: 24, padding: 16, justifyContent: "space-between", minHeight: 158, overflow: "hidden",
  },
  liveDotsRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 5, marginTop: -4 },
  liveScrollDot: { height: 5, borderRadius: 3 },
  liveTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  livePill: { backgroundColor: "rgba(255,255,255,0.68)", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  livePillT: { fontSize: 10, fontWeight: "800", color: "#141416", letterSpacing: 0.4 },
  liveTitle: { fontSize: 17, fontWeight: "700", letterSpacing: -0.3 },
  liveSub: { fontSize: 12, lineHeight: 17, fontWeight: "500" },
  liveCta: { fontSize: 12.5, fontWeight: "700", marginTop: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18 },
});
