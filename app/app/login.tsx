import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { supabase } from "../lib/supabase";

// Phone-OTP sign-in (email + Google/Apple can be added the same way).
export default function Login() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);

  async function sendOtp() {
    const { error } = await supabase.auth.signInWithOtp({ phone: "+91" + phone });
    if (error) return Alert.alert("Error", error.message);
    setSent(true);
  }
  async function verify() {
    const { error } = await supabase.auth.verifyOtp({ phone: "+91" + phone, token: otp, type: "sms" });
    if (error) Alert.alert("Error", error.message);
  }

  return (
    <View style={s.wrap}>
      <Text style={s.brand}>NFIL3D</Text>
      <Text style={s.h}>Sign in</Text>
      {!sent ? (
        <>
          <TextInput style={s.in} placeholder="Mobile number" keyboardType="phone-pad"
            value={phone} onChangeText={setPhone} maxLength={10} />
          <Pressable style={s.btn} onPress={sendOtp}><Text style={s.btnT}>Send OTP</Text></Pressable>
        </>
      ) : (
        <>
          <TextInput style={s.in} placeholder="Enter OTP" keyboardType="number-pad"
            value={otp} onChangeText={setOtp} maxLength={6} />
          <Pressable style={s.btn} onPress={verify}><Text style={s.btnT}>Verify</Text></Pressable>
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "#fff" },
  brand: { fontSize: 32, fontWeight: "800", marginBottom: 8 },
  h: { fontSize: 20, color: "#6C6C70", marginBottom: 24 },
  in: { borderWidth: 1, borderColor: "#E3E3E6", borderRadius: 14, padding: 16, fontSize: 16, marginBottom: 12 },
  btn: { backgroundColor: "#F7D347", borderRadius: 14, padding: 16, alignItems: "center" },
  btnT: { fontWeight: "700", fontSize: 16, color: "#000" },
});
