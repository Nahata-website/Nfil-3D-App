import { useEffect, useRef, useState } from "react";
import { Animated, Easing, View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Defs, LinearGradient, Polygon, Stop } from "react-native-svg";
import { useRouter, Stack } from "expo-router";
import { useColors } from "../lib/theme";
import { useStore } from "../lib/store";
import { QUIZ } from "../components/banners";
import BottomNav from "../components/BottomNav";

type Q = { q: string; opts: string[]; a: number };
const QUESTIONS: Q[] = [
  { q: "Which filament is easiest for beginners and prints at low temps?", opts: ["ABS", "PLA+", "Nylon", "PETG"], a: 1 },
  { q: "What nozzle temperature range suits most PLA+?", opts: ["180–200 °C", "200–220 °C", "250–270 °C", "140–160 °C"], a: 1 },
  { q: "Which material is best for flexible, bendable prints?", opts: ["TPU", "PLA", "ABS", "HIPS"], a: 0 },
  { q: "Why keep filament dry in a sealed box?", opts: ["Looks better", "Moisture ruins print quality", "It melts faster", "No reason"], a: 1 },
  { q: "Standard filament diameter for most desktop printers?", opts: ["3.00 mm", "2.85 mm", "1.75 mm", "0.4 mm"], a: 2 },
];

const CONFETTI = [
  { left: "8%", color: "#FF521B", w: 8, h: 14, delay: 0, dur: 2400 },
  { left: "16%", color: "#F7D347", w: 10, h: 8, delay: 300, dur: 2700 },
  { left: "24%", color: "#38BDF8", w: 7, h: 13, delay: 120, dur: 2200 },
  { left: "33%", color: "#A855F7", w: 9, h: 9, delay: 500, dur: 2600 },
  { left: "42%", color: "#34C759", w: 8, h: 14, delay: 200, dur: 2300 },
  { left: "51%", color: "#FF521B", w: 9, h: 10, delay: 650, dur: 2500 },
  { left: "60%", color: "#F7D347", w: 8, h: 14, delay: 100, dur: 2800 },
  { left: "68%", color: "#38BDF8", w: 10, h: 8, delay: 420, dur: 2350 },
  { left: "77%", color: "#A855F7", w: 8, h: 13, delay: 250, dur: 2650 },
  { left: "86%", color: "#34C759", w: 9, h: 9, delay: 550, dur: 2450 },
  { left: "92%", color: "#FF521B", w: 7, h: 12, delay: 150, dur: 2550 },
];

function ConfettiPiece({ left, color, w, h, delay, dur }: (typeof CONFETTI)[number]) {
  const fall = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(fall, {
          toValue: 1,
          duration: dur,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(fall, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [delay, dur, fall]);

  const translateY = fall.interpolate({ inputRange: [0, 1], outputRange: [-30, 320] });
  const rotate = fall.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "320deg"] });
  const opacity = fall.interpolate({ inputRange: [0, 0.15, 0.85, 1], outputRange: [0, 1, 1, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        left: left as any,
        width: w,
        height: h,
        borderRadius: 2,
        backgroundColor: color,
        opacity,
        transform: [{ translateY }, { rotate }],
      }}
    />
  );
}

function QuizCelebration({
  score,
  total,
  dark,
  c,
  onDone,
  onReplay,
}: {
  score: number;
  total: number;
  dark: boolean;
  c: any;
  onDone: () => void;
  onReplay: () => void;
}) {
  const badgeScale = useRef(new Animated.Value(0.3)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;
  const btnAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(badgeScale, { toValue: 1, friction: 5, tension: 150, useNativeDriver: true }),
      Animated.timing(titleAnim, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(statsAnim, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(btnAnim, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [badgeScale, titleAnim, statsAnim, btnAnim]);

  const coins = score * 20;
  const xp = score * 150;
  const levelUp = score >= 4;
  const bg = dark ? "#141210" : "#FFF8E6";
  const statBg = dark ? "#1E1D1B" : "#FFFFFF";

  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <Stack.Screen options={{ headerShown: true, title: "", headerStyle: { backgroundColor: bg }, headerTintColor: c.label }} />

      <View style={st.confettiBox} pointerEvents="none">
        {CONFETTI.map((p, idx) => (
          <ConfettiPiece key={idx} {...p} />
        ))}
      </View>

      <View style={st.result}>
        {/* Golden Hexagon Badge */}
        <Animated.View style={[st.hexWrap, { transform: [{ scale: badgeScale }] }]}>
          <Svg width={116} height={116} viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="hexGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFE066" />
                <Stop offset="100%" stopColor="#F5A623" />
              </LinearGradient>
            </Defs>
            <Polygon
              points="50,4 92,27 92,73 50,96 8,73 8,27"
              fill="url(#hexGrad)"
              stroke="#FFFFFF"
              strokeWidth={5}
            />
          </Svg>
          <View style={st.hexCenter}>
            <Text style={st.hexNum}>{score}</Text>
            <Text style={st.hexSub}>/ {total}</Text>
          </View>
        </Animated.View>

        <Animated.View
          style={{
            alignItems: "center",
            gap: 6,
            opacity: titleAnim,
            transform: [{ translateY: titleAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
          }}
        >
          <Text style={[st.levelTitle, { color: c.label }]}>{levelUp ? "LEVEL UP!" : "NICE TRY!"}</Text>
          <Text style={{ color: c.label2, textAlign: "center", fontSize: 13.5, lineHeight: 20 }}>
            {score === total
              ? "Perfect score! You're entered in this week's NFIL3D rewards draw."
              : "Score 5/5 to enter the weekly NFIL3D rewards draw."}
          </Text>
        </Animated.View>

        {/* Two Reward Stat Cards */}
        <Animated.View
          style={[
            st.statRow,
            {
              opacity: statsAnim,
              transform: [{ translateY: statsAnim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
            },
          ]}
        >
          <View style={[st.statCard, { backgroundColor: statBg, borderColor: c.sep }]}>
            <View style={[st.statDot, { backgroundColor: "#F7D347" }]}>
              <Ionicons name="logo-bitcoin" size={14} color="#141416" />
            </View>
            <Text style={[st.statVal, { color: c.label }]}>+{coins}</Text>
            <Text style={[st.statLbl, { color: c.label2 }]}>N-Coins Earned</Text>
          </View>

          <View style={[st.statCard, { backgroundColor: statBg, borderColor: c.sep }]}>
            <View style={[st.statDot, { backgroundColor: "#38BDF8" }]}>
              <Ionicons name="star" size={13} color="#FFFFFF" />
            </View>
            <Text style={[st.statVal, { color: c.label }]}>+{xp}</Text>
            <Text style={[st.statLbl, { color: c.label2 }]}>XP Earned</Text>
          </View>
        </Animated.View>

        <Animated.View
          style={{
            width: "100%",
            gap: 10,
            marginTop: 6,
            opacity: btnAnim,
            transform: [{ translateY: btnAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
          }}
        >
          <Pressable
            style={({ pressed }) => [st.continueBtn, pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 }]}
            onPress={onDone}
          >
            <Text style={st.continueT}>Continue</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [st.replayBtn, { backgroundColor: statBg, borderColor: c.sep }, pressed && { opacity: 0.8 }]}
            onPress={onReplay}
          >
            <Text style={{ color: c.label, fontWeight: "700", fontSize: 14 }}>Play Again</Text>
            <View style={st.bonusPill}>
              <Text style={st.bonusPillT}>+{coins} Coins</Text>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

export default function Quiz() {
  const c = useColors();
  const router = useRouter();
  const dark = useStore((s) => s.theme) === "dark";
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const q = QUESTIONS[i];
  const last = i === QUESTIONS.length - 1;

  const choose = (idx: number) => {
    if (picked == null) {
      setPicked(idx);
      if (idx === q.a) setScore((s) => s + 1);
    }
  };
  const next = () => {
    if (last) setDone(true);
    else {
      setI(i + 1);
      setPicked(null);
    }
  };
  const replay = () => {
    setI(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  if (done) {
    return (
      <QuizCelebration
        score={score}
        total={QUESTIONS.length}
        dark={dark}
        c={c}
        onDone={() => router.back()}
        onReplay={replay}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Filament Quiz", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 150, gap: 18, maxWidth: 720, width: "100%", alignSelf: "center" }}>
        <Image source={dark ? QUIZ.dark : QUIZ.light} style={st.banner} contentFit="cover" />
        <View style={st.track}>
          {QUESTIONS.map((_, k) => (
            <View key={k} style={[st.seg, { backgroundColor: k <= i ? c.accent : c.ph }]} />
          ))}
        </View>
        <Text style={{ color: c.label2, fontWeight: "600", fontSize: 13 }}>Question {i + 1} of {QUESTIONS.length}</Text>
        <Text style={[st.q, { color: c.label }]}>{q.q}</Text>
        <View style={{ gap: 10 }}>
          {q.opts.map((opt, idx) => {
            const isRight = idx === q.a;
            const chosen = picked === idx;
            let bg = c.card, border = c.sep, fg = c.label;
            if (picked != null) {
              if (isRight) { bg = "#E6F4EA"; border = "#1E9E4A"; fg = "#14532d"; }
              else if (chosen) { bg = "#FDECEA"; border = "#C0392B"; fg = "#7a271a"; }
            }
            return (
              <Pressable key={idx} disabled={picked != null} onPress={() => choose(idx)}
                style={[st.opt, { backgroundColor: bg, borderColor: border }]}>
                <Text style={{ color: fg, fontWeight: "600", fontSize: 15, flex: 1 }}>{opt}</Text>
                {picked != null && isRight && <Ionicons name="checkmark-circle" size={20} color="#1E9E4A" />}
                {picked != null && chosen && !isRight && <Ionicons name="close-circle" size={20} color="#C0392B" />}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      {picked != null && (
        <View style={[st.bar, { backgroundColor: c.bg, borderColor: c.sep, paddingBottom: 86 }]}>
          <Pressable style={[st.cta, { backgroundColor: c.label }]} onPress={next}>
            <Text style={{ color: c.bg, fontWeight: "800", fontSize: 16 }}>{last ? "See result" : "Next question"}</Text>
          </Pressable>
        </View>
      )}
      <BottomNav active="learn" />
    </View>
  );
}

const st = StyleSheet.create({
  banner: { width: "100%", aspectRatio: 1700 / 800, borderRadius: 22, overflow: "hidden" },
  track: { flexDirection: "row", gap: 6 },
  seg: { flex: 1, height: 5, borderRadius: 3 },
  q: { fontSize: 21, fontWeight: "700", lineHeight: 28, letterSpacing: -0.2 },
  opt: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 16 },
  bar: { padding: 16, paddingBottom: 28, borderTopWidth: StyleSheet.hairlineWidth },
  cta: { borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 16 },
  confettiBox: { position: "absolute", top: 0, left: 0, right: 0, height: 340, overflow: "hidden", zIndex: 1 },
  result: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 26, gap: 18, zIndex: 2 },
  hexWrap: { width: 116, height: 116, alignItems: "center", justifyContent: "center", position: "relative" },
  hexCenter: { position: "absolute", alignItems: "center", justifyContent: "center" },
  hexNum: { fontSize: 36, fontWeight: "900", color: "#FFFFFF", lineHeight: 38 },
  hexSub: { fontSize: 12, fontWeight: "700", color: "rgba(255,255,255,0.9)" },
  levelTitle: { fontSize: 24, fontWeight: "800", letterSpacing: 0.6 },
  statRow: { flexDirection: "row", gap: 12, width: "100%" },
  statCard: {
    flex: 1, borderRadius: 20, paddingVertical: 16, paddingHorizontal: 12,
    alignItems: "center", gap: 6, borderWidth: StyleSheet.hairlineWidth,
  },
  statDot: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  statVal: { fontSize: 20, fontWeight: "800" },
  statLbl: { fontSize: 11.5, fontWeight: "600" },
  continueBtn: {
    height: 52, borderRadius: 999, backgroundColor: "#FF521B",
    alignItems: "center", justifyContent: "center",
  },
  continueT: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  replayBtn: {
    height: 48, borderRadius: 999, borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18,
  },
  bonusPill: { backgroundColor: "#FFF3C4", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  bonusPillT: { fontSize: 11.5, fontWeight: "800", color: "#B87A00" },
});
