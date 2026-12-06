import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../lib/theme";

const labels = ["Spool price (₹)", "Net filament per spool (g)", "Filament used by print (g)"];

export default function FilamentCost() {
  const c = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState(["", "1000", ""]);
  const numbers = values.map(text => /^\d*\.?\d+$/.test(text.trim()) ? Number(text) : NaN);
  const valid = numbers.map((n, i) => Number.isFinite(n) && (i === 0 ? n >= 0 : n > 0));
  const cost = numbers[0] * numbers[2] / numbers[1];
  const showCost = valid.every(Boolean) && Number.isFinite(cost);

  return (
    <ScrollView style={{ backgroundColor: c.bg }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 18 }}>
      <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace("/(tabs)/learn")} style={{ alignSelf: "flex-start", paddingVertical: 10 }}>
        <Text style={{ color: c.label }}>‹ Back</Text>
      </Pressable>
      <Text style={{ fontSize: 28, fontWeight: "800", color: c.label }}>Filament cost</Text>
      <Text style={{ color: c.label2 }}>Use the net weight on your spool and the filament weight from your slicer, including supports.</Text>
      {labels.map((label, i) => (
        <View key={label} style={{ gap: 6 }}>
          <Text style={{ color: c.label, fontWeight: "600" }}>{label}</Text>
          <TextInput accessibilityLabel={label} keyboardType="decimal-pad" value={values[i]}
            placeholder={["e.g. 599", "1000", "e.g. 75"][i]} placeholderTextColor={c.label2}
            onChangeText={v => setValues(old => old.map((previous, index) => i === index ? v : previous))}
            style={{ color: c.label, backgroundColor: c.card, borderColor: c.sep, borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 18 }} />
          {!!values[i] && !valid[i] && <Text style={{ color: c.bad }}>{i === 0 ? "Enter a price of zero or more." : "Enter a weight above zero."}</Text>}
        </View>
      ))}
      <View style={{ backgroundColor: c.fill, borderRadius: 16, padding: 18, gap: 6 }}>
        <Text style={{ color: c.label }}>Estimated material cost</Text>
        <Text accessibilityLiveRegion="polite" style={{ color: c.label, fontSize: 28, fontWeight: "700" }}>{showCost ? "₹" + cost.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"}</Text>
        <Text style={{ color: c.label2 }}>Excludes electricity, labour and machine time.</Text>
      </View>
    </ScrollView>
  );
}
