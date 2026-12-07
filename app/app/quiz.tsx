import { useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, Stack } from "expo-router";
import { useColors } from "../lib/theme";
import { useStore } from "../lib/store";
import { QUIZ } from "../components/banners";

type Q = { q: string; opts: string[]; a: number };
const QUESTIONS: Q[] = [
  { q: "Which filament is easiest for beginners and prints at low temps?", opts: ["ABS", "PLA+", "Nylon", "PETG"], a: 1 },
  { q: "What nozzle temperature range suits most PLA+?", opts: ["180–200 °C", "200–220 °C", "250–270 °C", "140–160 °C"], a: 1 },
  { q: "Which material is best for flexible, bendable prints?", opts: ["TPU", "PLA", "ABS", "HIPS"], a: 0 },
  { q: "Why keep filament dry in a sealed box?", opts: ["Looks better", "Moisture ruins print quality", "It melts faster", "No reason"], a: 1 },
  { q: "Standard filament diameter for most desktop printers?", opts: ["3.00 mm", "2.85 mm", "1.75 mm", "0.4 mm"], a: 2 },
];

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

  const choose = (idx: number) => { if (picked == null) { setPicked(idx); if (idx === q.a) setScore((s) => s + 1); } };
  const next = () => { if (last) setDone(true); else { setI(i + 1); setPicked(null); } };

  if (done) {
    const perfect = score === QUESTIONS.length;
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Stack.Screen options={{ headerShown: true, title: "", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
        <View style={st.result}>
          <View style={[st.badge, { backgroundColor: perfect ? "#E6F4EA" : c.ph }]}>
            <Ionicons name={perfect ? "trophy" : "ribbon-outline"} size={46} color={perfect ? "#1E9E4A" : c.label2} />
          </View>
          <Text style={[st.score, { color: c.label }]}>{score} / {QUESTIONS.length}</Text>
          <Text style={{ color: c.label2, textAlign: "center", fontSize: 15, lineHeight: 22 }}>
            {perfect ? "Perfect score! You’re entered in this week’s draw for nfil3d.com coupons and products. 🎉"
                     : "Nice try! Come back next week for a fresh quiz and another shot at the draw."}
          </Text>
          <Pressable style={[st.cta, { backgroundColor: c.accent }]} onPress={() => router.back()}>
            <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 16 }}>Done</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Filament Basics", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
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
        <View style={[st.bar, { backgroundColor: c.bg, borderColor: c.sep }]}>
          <Pressable style={[st.cta, { backgroundColor: c.label }]} onPress={next}>
            <Text style={{ color: c.bg, fontWeight: "800", fontSize: 16 }}>{last ? "See result" : "Next question"}</Text>
          </Pressable>
        </View>
      )}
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
  result: { flex: 1, alignItems: "center", justifyContent: "center", padding: 30, gap: 16 },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center" },
  score: { fontSize: 44, fontWeight: "900", letterSpacing: -1 },
});
