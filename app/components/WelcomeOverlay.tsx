import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLayout } from "../lib/layout";

const LOGO_WHITE = require("../assets/brand/logo-white.png");

type SpotlightItem = {
  key: string;
  src: any;
  title: string;
  badge: string;
  chipLeft: string;
  chipRight: string;
  tint: string;
  glow: string;
};

const SPOTLIGHT_ITEMS: SpotlightItem[] = [
  {
    key: "prize",
    src: require("../assets/welcome/trophy.png"),
    title: "₹1,10,100 Prize Pool",
    badge: "7 Grand Winners",
    chipLeft: "Cash + Goodies",
    chipRight: "Jury + Public",
    tint: "#F7D347",
    glow: "rgba(247,211,71,0.22)",
  },
  {
    key: "printer",
    src: require("../assets/welcome/printer.png"),
    title: "N-Series 3D Printers",
    badge: "Pro Hardware",
    chipLeft: "High-Speed",
    chipRight: "Auto-Level",
    tint: "#3B82F6",
    glow: "rgba(59,130,246,0.22)",
  },
  {
    key: "spool",
    src: require("../assets/welcome/spool.png"),
    title: "NFIL3D HS PLA+ Spools",
    badge: "Made in India",
    chipLeft: "±0.02mm Tol",
    chipRight: "24+ Colors",
    tint: "#FF521B",
    glow: "rgba(255,82,27,0.22)",
  },
  {
    key: "model",
    src: require("../assets/welcome/model.png"),
    title: "Community STL Showcase",
    badge: "Open Challenge",
    chipLeft: "STL / 3MF",
    chipRight: "Live Voting",
    tint: "#10B981",
    glow: "rgba(16,185,129,0.22)",
  },
];

const SPARKLES = [
  { top: "14%", left: "12%", size: 5, color: "#F7D347" },
  { top: "22%", right: "12%", size: 4, color: "#FF521B" },
  { top: "48%", left: "8%", size: 4, color: "#3B82F6" },
  { top: "52%", right: "8%", size: 5, color: "#10B981" },
  { bottom: "32%", left: "16%", size: 4, color: "#A855F7" },
  { bottom: "28%", right: "16%", size: 5, color: "#F7D347" },
] as const;

const HIGHLIGHTS = [
  { icon: "flame-outline" as const, value: "342+", label: "Entries", tint: "#FF521B" },
  { icon: "people-outline" as const, value: "50/50", label: "Jury + Votes", tint: "#3B82F6" },
  { icon: "trophy-outline" as const, value: "7", label: "Winners", tint: "#F7D347" },
];

export default function WelcomeOverlay({ onDone }: { onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const { contentW } = useLayout();

  const [activeIdx, setActiveIdx] = useState(0);
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const switchScale = useRef(new Animated.Value(1)).current;
  const switchOpacity = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const ctaShimmer = useRef(new Animated.Value(0)).current;
  const fadeOut = useRef(new Animated.Value(1)).current;
  const dismissing = useRef(false);

  const active = SPOTLIGHT_ITEMS[activeIdx];

  // Continuous levitation + pulse + CTA shimmer loops
  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(ctaShimmer, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ctaShimmer, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    pulseLoop.start();
    shimmerLoop.start();
    return () => {
      floatLoop.stop();
      pulseLoop.stop();
      shimmerLoop.stop();
    };
  }, [ctaShimmer, floatAnim, pulseAnim]);

  // Auto-advance spotlight every 2.8s with progress bar
  useEffect(() => {
    progressAnim.setValue(0);
    const prog = Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2800,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    prog.start(({ finished }) => {
      if (finished) {
        selectIndex((activeIdx + 1) % SPOTLIGHT_ITEMS.length);
      }
    });
    return () => prog.stop();
  }, [activeIdx]);

  const selectIndex = (nextIdx: number) => {
    if (nextIdx === activeIdx) return;
    switchOpacity.setValue(0.3);
    switchScale.setValue(0.82);
    setActiveIdx(nextIdx);
    Animated.parallel([
      Animated.spring(switchScale, {
        toValue: 1,
        friction: 6,
        tension: 110,
        useNativeDriver: true,
      }),
      Animated.timing(switchOpacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleStart = () => {
    if (dismissing.current) return;
    dismissing.current = true;
    Animated.timing(fadeOut, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => onDone());
  };

  const heroY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [-7, 7] });
  const chipLeftY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [5, -5] });
  const chipRightY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [-4, 6] });
  const ringScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] });
  const sparkOpacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.95] });
  const shimmerX = ctaShimmer.interpolate({ inputRange: [0, 1], outputRange: [-180, 360] });
  const progressW = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  return (
    <Animated.View style={[st.root, { opacity: fadeOut }]}>
      {/* Ambient dark OLED aura blobs + sparkles */}
      <View pointerEvents="none" style={st.auraWrap}>
        <View style={[st.auraBlob, { top: "10%", left: "6%", backgroundColor: active.glow }]} />
        <View style={[st.auraBlob, { top: "24%", right: "4%", backgroundColor: "rgba(59,130,246,0.14)" }]} />
        <View style={[st.auraBlob, { bottom: "24%", left: "22%", backgroundColor: "rgba(247,211,71,0.10)" }]} />
        {SPARKLES.map((sp, idx) => (
          <Animated.View
            key={idx}
            style={[
              st.sparkle,
              {
                ...sp,
                width: sp.size,
                height: sp.size,
                borderRadius: sp.size / 2,
                backgroundColor: sp.color,
                opacity: sparkOpacity,
              } as any,
            ]}
          />
        ))}
      </View>

      <View
        style={[
          st.container,
          {
            maxWidth: contentW,
            paddingTop: insets.top + 16,
            paddingBottom: Math.max(insets.bottom, 22),
          },
        ]}
      >
        {/* Top Row: Brand Logo + Live Event Pill */}
        <View style={st.topRow}>
          <Image source={LOGO_WHITE} style={st.topLogo} resizeMode="contain" />
          <View style={st.liveBadge}>
            <Animated.View style={[st.liveDot, { opacity: sparkOpacity }]} />
            <Text style={st.liveText}>LIVE · #NFIL3DPIC2026</Text>
          </View>
        </View>

        {/* Interactive 3D Spotlight Stage */}
        <View style={st.stage}>
          {/* Pulsing Radar Rings */}
          <Animated.View
            pointerEvents="none"
            style={[
              st.radarOuter,
              { borderColor: `${active.tint}33`, transform: [{ scale: ringScale }] },
            ]}
          />
          <View
            pointerEvents="none"
            style={[st.radarInner, { backgroundColor: active.glow, borderColor: `${active.tint}55` }]}
          />

          {/* Floating Left & Right Spec Chips */}
          <Animated.View
            style={[
              st.floatChip,
              st.floatChipLeft,
              { borderColor: `${active.tint}44`, transform: [{ translateY: chipLeftY }] },
            ]}
          >
            <View style={[st.chipDot, { backgroundColor: active.tint }]} />
            <Text style={st.chipText}>{active.chipLeft}</Text>
          </Animated.View>

          <Animated.View
            style={[
              st.floatChip,
              st.floatChipRight,
              { borderColor: `${active.tint}44`, transform: [{ translateY: chipRightY }] },
            ]}
          >
            <Ionicons name="sparkles" size={11} color={active.tint} />
            <Text style={st.chipText}>{active.chipRight}</Text>
          </Animated.View>

          {/* Hero Floating 3D PNG (Tap to advance) */}
          <Pressable
            onPress={() => selectIndex((activeIdx + 1) % SPOTLIGHT_ITEMS.length)}
            style={st.heroTap}
          >
            <Animated.View
              style={{
                opacity: switchOpacity,
                transform: [{ translateY: heroY }, { scale: switchScale }],
                alignItems: "center",
              }}
            >
              <Image source={active.src} style={st.heroPng} resizeMode="contain" />
            </Animated.View>
          </Pressable>

          {/* Active Spotlight Title Pill */}
          <View style={[st.activeBadge, { borderColor: `${active.tint}55` }]}>
            <Text style={[st.activeBadgeTag, { color: active.tint }]}>{active.badge}</Text>
            <Text style={st.activeBadgeTitle}>{active.title}</Text>
          </View>

          {/* Interactive 4-Item Thumbnail Dock with Auto-Progress Bar */}
          <View style={st.dockRow}>
            {SPOTLIGHT_ITEMS.map((item, idx) => {
              const on = idx === activeIdx;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => selectIndex(idx)}
                  style={({ pressed }) => [
                    st.dockItem,
                    on && {
                      borderColor: item.tint,
                      backgroundColor: "rgba(255,255,255,0.10)",
                    },
                    pressed && { transform: [{ scale: 0.94 }] },
                  ]}
                >
                  <Image source={item.src} style={st.dockThumb} resizeMode="contain" />
                  {on && (
                    <View style={st.dockProgTrack}>
                      <Animated.View
                        style={[st.dockProgFill, { width: progressW, backgroundColor: item.tint }]}
                      />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Bottom Stats, Typography & Shimmering Get Started CTA */}
        <View style={st.bottom}>
          <View style={st.statsRow}>
            {HIGHLIGHTS.map((h) => (
              <View key={h.label} style={st.statPill}>
                <View style={[st.statIcon, { backgroundColor: `${h.tint}22` }]}>
                  <Ionicons name={h.icon} size={13} color={h.tint} />
                </View>
                <View>
                  <Text style={st.statVal}>{h.value}</Text>
                  <Text style={st.statLbl}>{h.label}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={st.titleBlock}>
            <Text style={st.headline}>Print India Challenge</Text>
            <Text style={st.subhead}>Compete &amp; Win ₹1,10,100</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Get Started"
            onPress={handleStart}
            style={({ pressed }) => [
              st.cta,
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.92 },
            ]}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                st.shimmerBeam,
                { transform: [{ translateX: shimmerX }, { rotate: "18deg" }] },
              ]}
            />
            <Text style={st.ctaT}>Get Started</Text>
            <Ionicons name="arrow-forward" size={18} color="#141418" />
          </Pressable>

          <Text style={st.footnote}>Tap any item above to preview · Filaments · Printers · STLs</Text>
        </View>
      </View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#07070A",
    zIndex: 100,
  },
  auraWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  auraBlob: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    ...(Platform.OS === "web" ? ({ filter: "blur(58px)" } as any) : null),
  },
  sparkle: {
    position: "absolute",
  },
  container: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 20,
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topLogo: {
    width: 78,
    height: 28,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#F7D347",
  },
  liveText: {
    color: "#E5E7EB",
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  stage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  radarOuter: {
    position: "absolute",
    width: 224,
    height: 224,
    borderRadius: 112,
    borderWidth: 1,
    borderStyle: "dashed",
    top: "14%",
  },
  radarInner: {
    position: "absolute",
    width: 156,
    height: 156,
    borderRadius: 78,
    borderWidth: 1,
    top: "22%",
  },
  floatChip: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: "rgba(18,18,24,0.88)",
    borderWidth: 1,
    zIndex: 4,
  },
  floatChipLeft: {
    left: 6,
    top: "26%",
  },
  floatChipRight: {
    right: 6,
    top: "42%",
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chipText: {
    color: "#F3F4F6",
    fontSize: 11,
    fontWeight: "700",
  },
  heroTap: {
    width: 170,
    height: 156,
    alignItems: "center",
    justifyContent: "center",
  },
  heroPng: {
    width: 152,
    height: 152,
  },
  activeBadge: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    gap: 2,
  },
  activeBadgeTag: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  activeBadgeTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  dockRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2,
  },
  dockItem: {
    width: 60,
    height: 54,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.10)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    padding: 6,
  },
  dockThumb: {
    width: 34,
    height: 34,
  },
  dockProgTrack: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  dockProgFill: {
    height: "100%",
  },
  bottom: {
    gap: 12,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  statIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  statVal: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
    lineHeight: 16,
  },
  statLbl: {
    color: "#9CA3AF",
    fontSize: 10,
    fontWeight: "600",
  },
  titleBlock: {
    alignItems: "center",
    gap: 3,
    marginTop: 2,
  },
  headline: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: -0.7,
    textAlign: "center",
  },
  subhead: {
    color: "#F7D347",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.2,
    textAlign: "center",
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#F7D347",
    borderRadius: 99,
    paddingVertical: 15,
    overflow: "hidden",
    shadowColor: "#F7D347",
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  shimmerBeam: {
    position: "absolute",
    top: -20,
    bottom: -20,
    width: 56,
    backgroundColor: "rgba(255,255,255,0.36)",
  },
  ctaT: {
    color: "#141418",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  footnote: {
    color: "#9CA3AF",
    fontSize: 11.5,
    fontWeight: "500",
    textAlign: "center",
  },
});
