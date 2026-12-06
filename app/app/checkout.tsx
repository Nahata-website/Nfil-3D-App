import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { Stack } from "expo-router";
import { STORE_URL } from "../lib/catalog";
import { useColors } from "../lib/theme";

export default function Checkout() {
  const c = useColors();
  const [linkError, setLinkError] = useState(false);

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.body}>
      <Stack.Screen options={{ headerShown: true, title: "Checkout", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <Text style={[styles.title, { color: c.label }]}>Complete your order on NFIL3D.com</Text>
      <Text style={{ color: c.label2, fontSize: 15, lineHeight: 23 }}>
        In-app payment is not available in this build. Your app cart stays here. Add your items again on the website to see current prices, delivery, and payment options.
      </Text>
      <Pressable accessibilityRole="link" style={[styles.button, { backgroundColor: c.accent }]}
        onPress={() => { setLinkError(false); void Linking.openURL(STORE_URL).catch(() => setLinkError(true)); }}>
        <Text style={{ color: c.accentFg, fontWeight: "700" }}>Open NFIL3D.com</Text>
      </Pressable>
      {linkError && <Text accessibilityRole="alert" style={{ color: c.bad }}>Could not open your browser. Visit nfil3d.com directly.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 24, gap: 14 },
  title: { fontSize: 25, fontWeight: "700" },
  button: { alignSelf: "flex-start", paddingHorizontal: 18, minHeight: 48, borderRadius: 12, justifyContent: "center" },
});
