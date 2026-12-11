import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../lib/theme";
import { inr } from "../lib/supabase";
import { addCoins, useStore } from "../lib/store";

type ConfettiSpec = {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
  color: string;
  delay: number;
};

const CONFETTI: ConfettiSpec[] = [
  { x: -128, y: -42, w: 9, h: 5, rot: 28, color: "#10B981", delay: 40 },
  { x: -94, y: -74, w: 6, h: 10, rot: -42, color: "#34D399", delay: 80 },
  { x: -64, y: -22, w: 8, h: 4, rot: 15, color: "#059669", delay: 110 },
  { x: -112, y: 18, w: 7, h: 7, rot: 54, color: "#6EE7B7", delay: 60 },
  { x: -46, y: -86, w: 10, h: 5, rot: -18, color: "#10B981", delay: 120 },
  { x: 48, y: -84, w: 8, h: 5, rot: 32, color: "#34D399", delay: 70 },
  { x: 86, y: -62, w: 6, h: 11, rot: -50, color: "#10B981", delay: 50 },
  { x: 126, y: -34, w: 9, h: 5, rot: -24, color: "#059669", delay: 95 },
  { x: 64, y: -16, w: 7, h: 6, rot: 46, color: "#6EE7B7", delay: 130 },
  { x: 112, y: 22, w: 8, h: 5, rot: 68, color: "#34D399", delay: 75 },
  { x: -142, y: -8, w: 6, h: 9, rot: -35, color: "#A7F3D0", delay: 100 },
  { x: 142, y: -6, w: 6, h: 9, rot: 40, color: "#A7F3D0", delay: 90 },
];

type CoinFlight = {
  startX: number;
  endX: number;
  arcX: number;
  delay: number;
};

const COIN_FLIGHTS: CoinFlight[] = [
  { startX: -18, endX: 78, arcX: 12, delay: 0 },
  { startX: 8, endX: 84, arcX: 48, delay: 60 },
  { startX: -32, endX: 72, arcX: -6, delay: 110 },
  { startX: 24, endX: 88, arcX: 66, delay: 160 },
  { startX: 0, endX: 80, arcX: 34, delay: 210 },
  { startX: -12, endX: 76, arcX: 20, delay: 260 },
];

function formatReceiptDate() {
  try {
    return new Date().toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Today";
  }
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function SerratedEdge({ width = 340 }: { width?: number }) {
  const teeth = 24;
  const toothW = width / teeth;
  const h = 10;
  let d = `M 0 0 L ${width} 0 L ${width} 2 `;
  for (let i = teeth; i > 0; i--) {
    const xMid = (i - 0.5) * toothW;
    const xLeft = (i - 1) * toothW;
    d += `L ${xMid.toFixed(1)} ${h} L ${xLeft.toFixed(1)} 2 `;
  }
  d += "Z";

  return (
    <Svg width="100%" height={h} viewBox={`0 0 ${width} ${h}`} preserveAspectRatio="none">
      <Path d={d} fill="#FFFFFF" />
    </Svg>
  );
}

export default function Success() {
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, total, mode } = useLocalSearchParams<{
    id?: string;
    total?: string;
    mode?: string;
  }>();

  const address = useStore((s) => s.address);
  const profile = useStore((s) => s.profile);
  const storedCoins = useStore((s) => s.coins);

  const customerName = profile.name?.trim() || address.name || "NFIL3D Maker";
  const initials = useMemo(() => getInitials(customerName), [customerName]);
  const orderNo = id ? "#" + String(id).slice(0, 8).toUpperCase() : "#NFIL3D";
  const amountNum = Number(total || 1499);
  const rewardCoins = Math.max(50, Math.round(amountNum * 0.1));
  const receiptDate = useMemo(() => formatReceiptDate(), []);

  const methodLabel =
    mode === "cod" ? "Cash on Delivery" : mode === "card" ? "Credit / Debit Card" : "UPI Instant Pay";
  const methodIcon: keyof typeof Ionicons.glyphMap =
    mode === "cod" ? "cash-outline" : mode === "card" ? "card-outline" : "flash-outline";

  // Animation values
  const badgeScale = useRef(new Animated.Value(0.3)).current;
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(12)).current;
  const slotOpacity = useRef(new Animated.Value(0)).current;
  const receiptY = useRef(new Animated.Value(-380)).current;

  const confettiAnim = useRef(CONFETTI.map(() => new Animated.Value(0))).current;
  const coinFlights = useRef(COIN_FLIGHTS.map(() => new Animated.Value(0))).current;

  const peelProgress = useRef(new Animated.Value(0)).current;
  const [stripW, setStripW] = useState(280);
  const [claimed, setClaimed] = useState(false);
  const claimedRef = useRef(false);
  const baseCoinsRef = useRef(storedCoins);
  const [displayCoins, setDisplayCoins] = useState(storedCoins);

  // Sync initial coin display if not claimed yet
  useEffect(() => {
    if (!claimedRef.current) {
      baseCoinsRef.current = storedCoins;
      setDisplayCoins(storedCoins);
    }
  }, [storedCoins]);

  // Entrance sequence: Badge + Confetti -> Title -> Printer Slot -> Receipt Slide Out
  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(badgeScale, {
          toValue: 1,
          friction: 5,
          tension: 95,
          useNativeDriver: true,
        }),
        Animated.timing(badgeOpacity, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
        ...confettiAnim.map((anim, idx) =>
          Animated.sequence([
            Animated.delay(CONFETTI[idx].delay),
            Animated.timing(anim, {
              toValue: 1,
              duration: 950,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ])
        ),
      ]),
    ]).start();

    Animated.sequence([
      Animated.delay(220),
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 320,
          useNativeDriver: true,
        }),
        Animated.timing(titleY, {
          toValue: 0,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    Animated.sequence([
      Animated.delay(420),
      Animated.timing(slotOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(receiptY, {
        toValue: 0,
        duration: 850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [badgeOpacity, badgeScale, confettiAnim, receiptY, slotOpacity, titleOpacity, titleY]);

  const triggerClaim = () => {
    if (claimedRef.current) return;
    claimedRef.current = true;
    setClaimed(true);

    const startVal = baseCoinsRef.current;
    addCoins(rewardCoins);

    // Peel strip completely away
    Animated.timing(peelProgress, {
      toValue: 1,
      duration: 360,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    // Launch flying coins toward counter
    Animated.parallel(
      coinFlights.map((anim, idx) =>
        Animated.sequence([
          Animated.delay(COIN_FLIGHTS[idx].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 620,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ])
      )
    ).start();

    // Rolling counter animation
    const counter = new Animated.Value(0);
    const sub = counter.addListener(({ value }) => {
      setDisplayCoins(Math.round(startVal + rewardCoins * value));
    });
    Animated.sequence([
      Animated.delay(180),
      Animated.timing(counter, {
        toValue: 1,
        duration: 720,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start(() => {
      counter.removeListener(sub);
      setDisplayCoins(startVal + rewardCoins);
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !claimedRef.current,
        onMoveShouldSetPanResponder: (_, g) => !claimedRef.current && Math.abs(g.dx) > 4,
        onPanResponderMove: (_, g) => {
          if (claimedRef.current) return;
          // Support both right-to-left peel (like the video) and left-to-right swipe
          const pct = Math.min(1, Math.max(0, Math.abs(g.dx) / Math.max(120, stripW * 0.65)));
          peelProgress.setValue(pct);
          if (pct >= 0.48) {
            triggerClaim();
          }
        },
        onPanResponderRelease: (_, g) => {
          if (claimedRef.current) return;
          const pct = Math.abs(g.dx) / Math.max(120, stripW * 0.65);
          if (pct >= 0.35 || Math.abs(g.dx) < 6) {
            // Also claim cleanly on tap
            triggerClaim();
          } else {
            Animated.spring(peelProgress, {
              toValue: 0,
              useNativeDriver: false,
            }).start();
          }
        },
      }),
    [stripW]
  );

  const foilWidth = peelProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ["100%", "0%"],
  });
  const foilOpacity = peelProgress.interpolate({
    inputRange: [0, 0.85, 1],
    outputRange: [1, 0.7, 0],
  });

  return (
    <View style={[st.screen, { backgroundColor: c.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={[
          st.scroll,
          { paddingTop: Math.max(insets.top + 20, 40), paddingBottom: 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Stage 1: Confetti + Green Checkmark Badge */}
        <View style={st.badgeStage}>
          {CONFETTI.map((item, idx) => {
            const anim = confettiAnim[idx];
            const translateX = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, item.x],
            });
            const translateY = anim.interpolate({
              inputRange: [0, 0.6, 1],
              outputRange: [0, item.y, item.y + 34],
            });
            const opacity = anim.interpolate({
              inputRange: [0, 0.15, 0.75, 1],
              outputRange: [0, 1, 1, 0],
            });
            const rotate = anim.interpolate({
              inputRange: [0, 1],
              outputRange: ["0deg", `${item.rot * 3}deg`],
            });
            return (
              <Animated.View
                key={idx}
                pointerEvents="none"
                style={[
                  st.confetti,
                  {
                    width: item.w,
                    height: item.h,
                    backgroundColor: item.color,
                    opacity,
                    transform: [{ translateX }, { translateY }, { rotate }],
                  },
                ]}
              />
            );
          })}

          <Animated.View
            style={[
              st.badgeWrap,
              {
                opacity: badgeOpacity,
                transform: [{ scale: badgeScale }],
              },
            ]}
          >
            <Svg width={78} height={78} viewBox="0 0 78 78">
              <Defs>
                <LinearGradient id="badgeGrad" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor="#2EE59D" />
                  <Stop offset="1" stopColor="#129E63" />
                </LinearGradient>
              </Defs>
              <Circle cx="39" cy="39" r="38" fill="url(#badgeGrad)" />
              <Path
                d="M24 40.5 L34 50.5 L54.5 28.5"
                stroke="#FFFFFF"
                strokeWidth={5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </Animated.View>
        </View>

        <Animated.View
          style={{
            opacity: titleOpacity,
            transform: [{ translateY: titleY }],
            alignItems: "center",
            marginTop: 12,
            marginBottom: 22,
          }}
        >
          <Text style={[st.title, { color: c.label }]}>
            {mode === "cod" ? "Order Confirmed" : "Payment Complete"}
          </Text>
          <Text style={[st.subtitle, { color: c.label2 }]}>
            {mode === "cod"
              ? `Order ${orderNo} confirmed · Pay cash on delivery`
              : `Order ${orderNo} confirmed · Receipt printed`}
          </Text>
        </Animated.View>

        {/* Stage 2: Printer Slot + Sliding Thermal Receipt */}
        <Animated.View style={[st.printerWrap, { opacity: slotOpacity }]}>
          {/* Printer Slot Lip */}
          <View style={st.printerSlotOuter}>
            <View style={st.printerSlotInner} />
          </View>

          {/* Clipped Window for Receipt Slide-Down */}
          <View style={st.receiptClip}>
            <Animated.View
              style={[
                st.receiptOuter,
                { transform: [{ translateY: receiptY }] },
              ]}
            >
              <View style={st.receiptPaper}>
                {/* Receipt Top Shadow from Slot */}
                <View style={st.slotShadowBand} />

                {/* Total Amount */}
                <Text style={st.receiptAmount}>{inr(amountNum)}</Text>

                {/* Merchant Row */}
                <View style={st.receiptRow}>
                  <View style={st.merchantBadge}>
                    <Ionicons name="cube" size={13} color="#FFFFFF" />
                  </View>
                  <Text style={st.receiptMerchant}>nfil3d.com</Text>
                  <Text style={st.receiptOrderTag}>{orderNo}</Text>
                </View>

                <View style={st.divider} />

                {/* Customer + Live Coins Row */}
                <View style={st.receiptRowBetween}>
                  <View style={st.rowLeft}>
                    <View style={st.avatarPill}>
                      <Text style={st.avatarText}>{initials}</Text>
                    </View>
                    <Text style={st.rowTitle} numberOfLines={1}>
                      {customerName}
                    </Text>
                  </View>

                  <View style={st.coinPill}>
                    <View style={st.coinIcon}>
                      <Ionicons name="star" size={9} color="#FFFFFF" />
                    </View>
                    <Text style={st.coinText}>{displayCoins.toLocaleString("en-IN")}</Text>
                  </View>
                </View>

                {/* Payment Method Row */}
                <View style={st.receiptRowBetween}>
                  <View style={st.rowLeft}>
                    <View style={st.methodBadge}>
                      <Ionicons name={methodIcon} size={14} color="#D97706" />
                    </View>
                    <Text style={st.rowTitle}>{methodLabel}</Text>
                  </View>
                  <View style={st.paidPill}>
                    <Text style={st.paidPillText}>{mode === "cod" ? "COD" : "PAID"}</Text>
                  </View>
                </View>

                {/* Date Row */}
                <View style={st.receiptRowBetween}>
                  <Text style={st.dateText}>{receiptDate}</Text>
                  <Text style={st.gstText}>Incl. 18% GST</Text>
                </View>

                {/* Flying Coins Layer (from Peel bar up to Coin Counter) */}
                {COIN_FLIGHTS.map((flight, idx) => {
                  const anim = coinFlights[idx];
                  const tx = anim.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [flight.startX, flight.arcX, flight.endX],
                  });
                  const ty = anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -142],
                  });
                  const sc = anim.interpolate({
                    inputRange: [0, 0.3, 0.85, 1],
                    outputRange: [0.6, 1.15, 0.9, 0.3],
                  });
                  const op = anim.interpolate({
                    inputRange: [0, 0.1, 0.85, 1],
                    outputRange: [0, 1, 1, 0],
                  });
                  return (
                    <Animated.View
                      key={idx}
                      pointerEvents="none"
                      style={[
                        st.flyingCoin,
                        {
                          opacity: op,
                          transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }],
                        },
                      ]}
                    >
                      <Ionicons name="star" size={10} color="#F8FAFC" />
                    </Animated.View>
                  );
                })}

                {/* Stage 3: Interactive Peel-to-Claim Metallic Strip */}
                <View
                  style={st.peelTrack}
                  onLayout={(e) => setStripW(e.nativeEvent.layout.width)}
                  {...panResponder.panHandlers}
                >
                  {/* Revealed Reward Layer Underneath */}
                  <View style={st.revealedLayer}>
                    <View style={st.revealedCoin}>
                      <Ionicons name="star" size={12} color="#FFFFFF" />
                    </View>
                    <Text style={st.revealedText}>+{rewardCoins} NFIL3D Coins</Text>
                    {claimed && (
                      <View style={st.claimedTag}>
                        <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                        <Text style={st.claimedTagText}>Claimed</Text>
                      </View>
                    )}
                  </View>

                  {/* Metallic Peel Foil Overlay */}
                  <Animated.View
                    pointerEvents={claimed ? "none" : "auto"}
                    style={[
                      st.foilOverlay,
                      {
                        width: foilWidth,
                        opacity: foilOpacity,
                      },
                    ]}
                  >
                    <Pressable onPress={triggerClaim} style={st.foilPressable}>
                      <Text style={st.foilText}>Peel to claim</Text>
                      <View style={st.foilGrip}>
                        <View style={st.gripLine} />
                        <View style={st.gripLine} />
                      </View>
                    </Pressable>
                  </Animated.View>
                </View>
              </View>

              {/* Serrated Paper Bottom Edge */}
              <SerratedEdge />
            </Animated.View>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View
        style={[
          st.bar,
          {
            backgroundColor: c.bg,
            paddingBottom: Math.max(insets.bottom + 14, 24),
          },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            st.ghost,
            { borderColor: c.sep },
            pressed && { opacity: 0.75, transform: [{ scale: 0.98 }] },
          ]}
          onPress={() =>
            router.replace({ pathname: "/orders", params: id ? { placed: id } : {} })
          }
        >
          <Text style={{ color: c.label, fontWeight: "700", fontSize: 15 }}>View order</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            st.cta,
            { backgroundColor: c.accent },
            pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
          ]}
          onPress={() => router.replace("/(tabs)")}
        >
          <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 15 }}>
            Continue shopping
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  screen: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  badgeStage: {
    width: 120,
    height: 92,
    alignItems: "center",
    justifyContent: "center",
  },
  confetti: {
    position: "absolute",
    borderRadius: 2,
  },
  badgeWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    shadowColor: "#10B981",
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: "500",
    marginTop: 4,
    textAlign: "center",
  },
  printerWrap: {
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
  },
  printerSlotOuter: {
    width: "100%",
    height: 16,
    borderRadius: 8,
    backgroundColor: "#E2E4E9",
    paddingHorizontal: 10,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    zIndex: 2,
  },
  printerSlotInner: {
    height: 5,
    borderRadius: 3,
    backgroundColor: "#9BA1AB",
  },
  receiptClip: {
    width: "92%",
    marginTop: -8,
    overflow: "hidden",
    paddingBottom: 14,
  },
  receiptOuter: {
    width: "100%",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  receiptPaper: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 12,
  },
  slotShadowBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: "rgba(0,0,0,0.06)",
  },
  receiptAmount: {
    fontSize: 28,
    fontWeight: "900",
    color: "#111318",
    letterSpacing: -0.6,
    marginTop: 4,
  },
  receiptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  merchantBadge: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: "#141418",
    alignItems: "center",
    justifyContent: "center",
  },
  receiptMerchant: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F232B",
    flex: 1,
  },
  receiptOrderTag: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#6B7280",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  divider: {
    height: 1,
    backgroundColor: "#ECEEF2",
    marginVertical: 2,
  },
  receiptRowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    flex: 1,
  },
  avatarPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#E0E7FF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#4338CA",
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1F232B",
    flexShrink: 1,
  },
  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  coinIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#9CA3AF",
    alignItems: "center",
    justifyContent: "center",
  },
  coinText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#374151",
  },
  methodBadge: {
    width: 26,
    height: 26,
    borderRadius: 7,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  paidPill: {
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paidPillText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#059669",
    letterSpacing: 0.4,
  },
  dateText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4B5563",
  },
  gstText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#9CA3AF",
  },
  flyingCoin: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#94A3B8",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  peelTrack: {
    marginTop: 6,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#CBD5E1",
    overflow: "hidden",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#B8C2CF",
  },
  revealedLayer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
  },
  revealedCoin: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#64748B",
    alignItems: "center",
    justifyContent: "center",
  },
  revealedText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  claimedTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    marginLeft: 4,
  },
  claimedTagText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#059669",
  },
  foilOverlay: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "#F1F5F9",
    borderRadius: 11,
    borderRightWidth: 2,
    borderRightColor: "#CBD5E1",
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 2, height: 0 },
  },
  foilPressable: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  foilText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#64748B",
  },
  foilGrip: {
    flexDirection: "row",
    gap: 3,
    alignItems: "center",
  },
  gripLine: {
    width: 2,
    height: 16,
    borderRadius: 1,
    backgroundColor: "#94A3B8",
  },
  bar: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  ghost: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
  },
  cta: {
    flex: 1.4,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
  },
});
