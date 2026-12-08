import { useState } from "react";
import { View, Text, ScrollView, Pressable, StyleSheet, Modal } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../lib/theme";
import { useStore } from "../../lib/store";
import { useLayout } from "../../lib/layout";
import Header, { HEADER_H } from "../../components/Header";
import { QUIZ } from "../../components/banners";

type Guide = {
  title: string;
  sub: string;
  icon: any;
  tip: string;
  ctaLabel: string;
  ctaRoute: string;
  steps: string[];
};

const GUIDES: Guide[] = [
  {
    title: "Your first print",
    sub: "All printers · 6 steps",
    icon: "print-outline",
    tip: "Start with NFIL3D HS PLA+ at 205°C nozzle and 60°C bed for effortless first-layer adhesion.",
    ctaLabel: "Shop 3D Printers",
    ctaRoute: "/(tabs)/shop?cat=printer",
    steps: [
      "Place your N1, N2, or Mini-N printer on a flat, vibration-free surface.",
      "Run auto-bed leveling (or paper-test the 4 corners) before loading filament.",
      "Preheat nozzle to 205°C and feed 1.75mm NFIL3D PLA+ until it extrudes smoothly.",
      "Slice a calibration cube or Benchy in Cura/OrcaSlicer at 0.2mm layer height.",
      "Watch the first layer closely — lines should be gently squished with no gaps.",
      "Let the build plate cool below 40°C before flexing or removing your print.",
    ],
  },
  {
    title: "Storing filament",
    sub: "Filaments · 4 steps",
    icon: "cube-outline",
    tip: "PETG, TPU, and Nylon absorb moisture within hours — always reseal spools right after printing.",
    ctaLabel: "Browse Filaments",
    ctaRoute: "/(tabs)/shop?cat=filament",
    steps: [
      "Tuck the loose filament end through the spool rim holes so it never tangles.",
      "Place the spool inside an airtight zip bag or dry-box with fresh silica gel packs.",
      "Keep spools away from direct sunlight, AC vents, and humid windows.",
      "If filament pops or strings while printing, dry it at 50–55°C for 4–6 hours.",
    ],
  },
  {
    title: "Choosing a material",
    sub: "PLA+, PETG, ABS, TPU",
    icon: "color-filter-outline",
    tip: "80% of indoor models & competition entries print best in NFIL3D HS PLA+ or Matte PLA+.",
    ctaLabel: "Explore Filaments",
    ctaRoute: "/(tabs)/shop?cat=filament",
    steps: [
      "HS PLA+ (195–220°C): Easiest to print, crisp details, great for figurines & prototypes.",
      "PETG (230–245°C): Stronger, water-resistant, ideal for mechanical brackets & outdoor parts.",
      "TPU 95A (215–230°C): Rubber-like flexibility for phone cases, wheels & shock mounts.",
      "ABS / ASA (240–260°C): High heat resistance for enclosures & automotive parts (use enclosure).",
    ],
  },
  {
    title: "3D pen: getting started",
    sub: "3D pens · 5 steps",
    icon: "brush-outline",
    tip: "Use low-temp PLA mode (185–195°C) for kids and beginners for smooth, safe flow.",
    ctaLabel: "Shop 3D Pens",
    ctaRoute: "/(tabs)/shop?cat=pen",
    steps: [
      "Connect the USB/power adapter and select PLA mode on the LED display.",
      "Wait until the indicator turns green (heated to ~190°C).",
      "Press the forward feed button and gently insert 1.75mm filament into the top port.",
      "Trace your outline on a silicone mat or stencil template at steady speed.",
      "Always unload filament after finishing so the nozzle never clogs when cooling.",
    ],
  },
  {
    title: "Pen refills and colours",
    sub: "Refills · 3 steps",
    icon: "color-palette-outline",
    tip: "Trim filament ends at a 45° angle before switching colours so it feeds cleanly.",
    ctaLabel: "View Pen Kits",
    ctaRoute: "/(tabs)/shop?cat=pen",
    steps: [
      "Hold the reverse button to retract the current colour completely out of the pen.",
      "Snip a clean 45° tip on the next 1.75mm NFIL3D refill strand.",
      "Feed the new colour until the previous colour clears the nozzle completely.",
    ],
  },
  {
    title: "Bed adhesion tips",
    sub: "Troubleshooting · 5 steps",
    icon: "build-outline",
    tip: "90% of warping issues disappear after cleaning the PEI sheet with isopropyl alcohol (IPA).",
    ctaLabel: "Take Filament Quiz",
    ctaRoute: "/quiz",
    steps: [
      "Wipe the print bed with isopropyl alcohol (or warm soapy water) to remove finger oils.",
      "Lower your Z-offset by -0.05mm if first-layer lines look round and don't stick.",
      "Slow down first-layer print speed to 25–30 mm/s for tricky geometries.",
      "Enable a 5mm Brim in your slicer for tall, thin parts with small footprints.",
      "Keep cooling fan OFF for layer 1 so filament bonds warmly to the bed.",
    ],
  },
];

export default function Learn() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const dark = useStore((s) => s.theme) === "dark";
  const { isTablet, px } = useLayout();
  const [activeGuide, setActiveGuide] = useState<Guide | null>(null);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + HEADER_H + 10,
          paddingHorizontal: px,
          paddingBottom: insets.bottom + 110,
          gap: 20,
          maxWidth: isTablet ? 760 : undefined,
          width: "100%",
          alignSelf: "center",
        }}
      >
        <Text style={[styles.title, { color: c.label }]}>Learn</Text>

        <Pressable
          onPress={() => router.push("/quiz")}
          style={({ pressed }) => pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] }}
        >
          <Image source={dark ? QUIZ.dark : QUIZ.light} style={styles.quiz} contentFit="cover" transition={150} />
        </Pressable>

        <View style={{ gap: 12 }}>
          <Text style={[styles.secTitle, { color: c.label }]}>Guides</Text>
          <View style={[styles.group, { backgroundColor: c.card, borderColor: c.sep }]}>
            {GUIDES.map((g, i) => (
              <Pressable
                key={g.title}
                onPress={() => setActiveGuide(g)}
                style={({ pressed }) => [
                  styles.cell,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep },
                  pressed && { backgroundColor: c.fill },
                ]}
              >
                <View style={[styles.gi, { backgroundColor: c.ph }]}>
                  <Ionicons name={g.icon} size={20} color="#E0A400" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.label, fontWeight: "600", fontSize: 15 }}>{g.title}</Text>
                  <Text style={{ color: c.label2, fontSize: 13, marginTop: 1 }}>{g.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.label2} />
              </Pressable>
            ))}
          </View>
        </View>

        <Text style={{ color: c.label2, fontSize: 12, textAlign: "center" }}>
          Tap any guide for step-by-step NFIL3D instructions.
        </Text>
      </ScrollView>

      {/* Interactive Guide Detail Modal */}
      <Modal
        visible={!!activeGuide}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveGuide(null)}
      >
        <View style={styles.backdrop}>
          {activeGuide && (
            <View style={[styles.modalCard, { backgroundColor: c.card }]}>
              <View style={styles.modalHead}>
                <View style={[styles.gi, { backgroundColor: "rgba(247,211,71,0.18)" }]}>
                  <Ionicons name={activeGuide.icon} size={22} color="#E0A400" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: c.label, fontSize: 18, fontWeight: "800" }}>{activeGuide.title}</Text>
                  <Text style={{ color: c.label2, fontSize: 12.5 }}>{activeGuide.sub}</Text>
                </View>
                <Pressable onPress={() => setActiveGuide(null)} hitSlop={10}>
                  <Ionicons name="close-circle" size={26} color={c.label2} />
                </Pressable>
              </View>

              <ScrollView style={{ maxHeight: 340 }} contentContainerStyle={{ gap: 10 }}>
                {activeGuide.steps.map((step, idx) => (
                  <View key={idx} style={[styles.stepRow, { backgroundColor: c.fill }]}>
                    <View style={styles.stepNum}>
                      <Text style={styles.stepNumT}>{idx + 1}</Text>
                    </View>
                    <Text style={{ flex: 1, color: c.label, fontSize: 13.5, lineHeight: 19 }}>{step}</Text>
                  </View>
                ))}

                <View style={styles.tipBox}>
                  <Ionicons name="bulb-outline" size={16} color="#141418" />
                  <Text style={{ flex: 1, color: "#141418", fontSize: 12.5, fontWeight: "700", lineHeight: 18 }}>
                    Pro Tip: {activeGuide.tip}
                  </Text>
                </View>
              </ScrollView>

              <Pressable
                style={styles.modalBtn}
                onPress={() => {
                  const route = activeGuide.ctaRoute;
                  setActiveGuide(null);
                  router.push(route as any);
                }}
              >
                <Text style={styles.modalBtnT}>{activeGuide.ctaLabel} →</Text>
              </Pressable>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  quiz: { width: "100%", aspectRatio: 1700 / 800, borderRadius: 22, overflow: "hidden" },
  secTitle: { fontSize: 20, fontWeight: "700" },
  group: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, overflow: "hidden" },
  cell: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  gi: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
    padding: 12,
  },
  modalCard: {
    borderRadius: 22,
    padding: 16,
    gap: 14,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  modalHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 10,
    borderRadius: 12,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#F7D347",
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumT: { color: "#141418", fontSize: 12, fontWeight: "800" },
  tipBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#F7D347",
    padding: 12,
    borderRadius: 12,
  },
  modalBtn: {
    backgroundColor: "#FF521B",
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: "center",
  },
  modalBtnT: { color: "#FFF", fontSize: 14, fontWeight: "800" },
});
