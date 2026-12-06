import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from "react-native";
import { useRouter, Stack } from "expo-router";
import { useColors } from "../lib/theme";
import { useStore, setAddress } from "../lib/store";

function Field({ label, value, onChange, multiline, keyboard, ph }: any) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: c.label2, fontSize: 13, fontWeight: "600" }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={ph}
        placeholderTextColor={c.label2}
        keyboardType={keyboard}
        multiline={multiline}
        style={[st.input, { backgroundColor: c.fill, color: c.label, height: multiline ? 88 : 50, textAlignVertical: multiline ? "top" : "center" }]}
      />
    </View>
  );
}

export default function AddressScreen() {
  const c = useColors();
  const router = useRouter();
  const addr = useStore((s) => s.address);
  const [name, setName] = useState(addr.name);
  const [line, setLine] = useState(addr.line);
  const [phone, setPhone] = useState(addr.phone);

  const save = () => {
    setAddress({ name: name.trim(), line: line.trim(), phone: phone.trim() });
    router.back();
  };


  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ headerShown: true, title: "Delivery address", headerStyle: { backgroundColor: c.bg }, headerTintColor: c.label }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Field label="Full name" value={name} onChange={setName} ph="Your name" />
        <Field label="Address" value={line} onChange={setLine} multiline ph="Flat, street, area, city, PIN" />
        <Field label="Phone" value={phone} onChange={setPhone} keyboard="phone-pad" ph="+91 …" />
      </ScrollView>
      <View style={[st.bar, { backgroundColor: c.bg, borderColor: c.sep }]}>
        <Pressable style={[st.cta, { backgroundColor: c.accent }]} onPress={save}>
          <Text style={{ color: c.accentFg, fontWeight: "800", fontSize: 16 }}>Save address</Text>
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  input: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  bar: { padding: 16, paddingBottom: 28, borderTopWidth: StyleSheet.hairlineWidth },
  cta: { borderRadius: 14, alignItems: "center", justifyContent: "center", paddingVertical: 16 },
});
