import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { useColors, useIsDark } from "../lib/theme";
import LiquidGlass from "../components/LiquidGlass";
import { HERO, LOGIN_SLIDES } from "../components/banners";

const WEB_ORIGIN = "https://nfil3d-app.graphics-nahata.workers.dev";

// Login hero: filament imagery only (no printers / 3D pens).
const AUTH_SLIDES = [
  {
    key: "explore",
    tag: "EXPLORE NFIL3D",
    title: "Premium PLA+ Filaments",
    sub: "111+ materials & free community models",
    image: require("../assets/banners/bento-hspla.webp"),
    pos: "center" as const,
  },
];

type Mode = "login" | "signup" | "welcome" | "phone";

const YELLOW = "#F7D347";
const AMBER = "#E5A900";
const DARK = "#141416";
const MUTED = "#6C6C70";
const INPUT_BG = "#F2F2F7";

const GoogleSvg = () => (
  <Svg width={20} height={20} viewBox="0 0 24 24">
    <Path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
    <Path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
    <Path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
    <Path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
  </Svg>
);

const AppleSvg = ({ color = DARK }: { color?: string }) => (
  <Svg width={19} height={19} viewBox="0 0 24 24">
    <Path fill={color} d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
  </Svg>
);

const PhoneSvg = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      stroke={AMBER}
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"
    />
  </Svg>
);

export default function Login() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const c = useColors();
  const dark = useIsDark();
  const { width, height } = useWindowDimensions();
  const slideW = Math.max(1, width);
  const heroH = Math.min(270, Math.max(220, Math.round(height * 0.31)));
  const [slideIdx, setSlideIdx] = useState(0);
  const slideRef = useRef<ScrollView>(null);

  useEffect(() => {
    const t = setInterval(() => {
      setSlideIdx((prev) => {
        const next = (prev + 1) % AUTH_SLIDES.length;
        slideRef.current?.scrollTo({ x: next * slideW, animated: true });
        return next;
      });
    }, 2000);
    return () => clearInterval(t);
  }, [slideW]);
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  const notify = (text: string, ok = false) => {
    setMsg({ text, ok });
    if (!ok) Alert.alert("NFIL3D", text);
  };

  async function signInEmail() {
    if (!email.trim() || !password) return notify("Enter your email and password.");
    setMsg(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes("invalid login credentials")) {
        return notify("Wrong email or password. If you joined with Google, tap the Google button, or use Forgot password? to set a new one.");
      }
      if (m.includes("email not confirmed")) {
        return notify("Please confirm your email first — open the link we sent you, then log in.");
      }
      return notify(error.message);
    }
  }

  async function signUpEmail() {
    if (!email.trim() || password.length < 6) {
      return notify("Enter a valid email and password (6+ characters).");
    }
    setMsg(null);
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: name.trim() ? { data: { full_name: name.trim() } } : undefined,
    });
    setBusy(false);
    if (error) return notify(error.message);
    // Supabase returns a user with no identities when the email is already registered.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setMode("login");
      return notify("An account with this email already exists. Log in, or tap Forgot password? to reset it.");
    }
    if (!data.session) {
      notify("Account created! Check your email to confirm, then log in.", true);
      setMode("login");
    }
  }

  async function forgotPassword() {
    if (!email.trim()) return notify("Enter your email first to reset your password.");
    setMsg(null);
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${WEB_ORIGIN}/reset-password`,
    });
    setBusy(false);
    if (error) return notify(error.message);
    notify("If this email has an account, a reset link is on its way. Check your inbox and spam folder.", true);
  }

  async function sendOtp() {
    if (phone.length < 10) return notify("Enter a valid 10-digit mobile number.");
    setMsg(null);
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: "+91" + phone });
    setBusy(false);
    if (error) return notify(error.message);
    setSent(true);
  }

  async function verifyOtp() {
    setMsg(null);
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone: "+91" + phone, token: otp, type: "sms" });
    setBusy(false);
    if (error) return notify(error.message);
  }

  async function oauth(provider: "google" | "apple") {
    setMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : WEB_ORIGIN },
    });
    if (error) notify(`Enable ${provider} sign-in in Supabase Auth to use it.`);
  }

  async function browseGuest() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      setBusy(true);
      const { error } = await supabase.auth.signInAnonymously();
      setBusy(false);
      if (error) return notify(error.message);
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  }

  const SocialCircles = () => (
    <View style={st.socialBlock}>
      <View style={st.orRow}>
        <View style={st.line} />
        <Text style={st.or}>OR</Text>
        <View style={st.line} />
      </View>
      <View style={st.circleRow}>
        <LiquidGlass variant="clear" style={st.circleGlass}>
          <Pressable style={st.circleBtn} onPress={() => oauth("google")} accessibilityLabel="Continue with Google">
            <GoogleSvg />
          </Pressable>
        </LiquidGlass>
        <LiquidGlass variant="clear" style={st.circleGlass}>
          <Pressable style={st.circleBtn} onPress={() => oauth("apple")} accessibilityLabel="Continue with Apple">
            <AppleSvg color={dark ? "#FFFFFF" : DARK} />
          </Pressable>
        </LiquidGlass>
        <LiquidGlass variant="clear" style={st.circleGlass}>
          <Pressable
            style={st.circleBtn}
            onPress={() => { setMsg(null); setSent(false); setMode("phone"); }}
            accessibilityLabel="Continue with Phone"
          >
            <PhoneSvg />
          </Pressable>
        </LiquidGlass>
      </View>
      <Text style={st.socialHint}>Sign in with another account</Text>
    </View>
  );

  return (
    <View style={st.root}>
      {/* Full-bleed edge-to-edge 2s auto-sliding background showcase */}
      <View style={[st.hero, { height: heroH }]}>
        <ScrollView
          ref={slideRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / slideW);
            setSlideIdx(Math.max(0, Math.min(AUTH_SLIDES.length - 1, i)));
          }}
          style={{ width: slideW, height: heroH }}
        >
          {AUTH_SLIDES.map((s) => (
            <View key={s.key} style={[st.slideCard, { width: slideW, height: heroH, paddingTop: insets.top + 14 }]}>
              <Image source={s.image} style={StyleSheet.absoluteFillObject} contentFit="cover" contentPosition={s.pos} />
              <View style={st.slideOverlay} />
              <View style={st.slideInner}>
                <View style={st.slidePill}>
                  <Text style={st.slidePillT}>{s.tag}</Text>
                </View>
                <Text style={st.slideTitle} numberOfLines={1}>{s.title}</Text>
                <Text style={st.slideSub} numberOfLines={1}>{s.sub}</Text>
              </View>
            </View>
          ))}
        </ScrollView>

        <LiquidGlass variant="clear" style={[st.skip, { top: insets.top + 12 }]}>
          <Pressable
            onPress={browseGuest}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Skip and browse as guest"
            style={st.skipInner}
          >
            <Ionicons name="close" size={18} color="#FFFFFF" />
          </Pressable>
        </LiquidGlass>

        {AUTH_SLIDES.length > 1 && (
        <View style={st.slideDots} pointerEvents="box-none">
          <LiquidGlass variant="clear" style={st.slideDotsPill}>
            {AUTH_SLIDES.map((s, i) => (
              <Pressable
                key={s.key}
                onPress={() => {
                  setSlideIdx(i);
                  slideRef.current?.scrollTo({ x: i * slideW, animated: true });
                }}
                style={[
                  st.slideDot,
                  { width: slideIdx === i ? 18 : 6, backgroundColor: slideIdx === i ? YELLOW : "rgba(255,255,255,0.45)" },
                ]}
              />
            ))}
          </LiquidGlass>
        </View>
        )}
      </View>

      <ScrollView
        style={[st.bodySheet, { backgroundColor: c.bg }]}
        contentContainerStyle={{ paddingHorizontal: 26, paddingTop: 16, paddingBottom: Math.max(insets.bottom, 14), gap: 11, maxWidth: 520, width: "100%", alignSelf: "center" }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {mode === "welcome" && (
          <>
            <Text style={st.heading}>Welcome !</Text>
            <Pressable style={st.solidBtn} onPress={() => { setMsg(null); setMode("signup"); }}>
              <Text style={st.solidBtnT}>Create Account</Text>
            </Pressable>
            <Pressable style={st.outlineBtn} onPress={() => { setMsg(null); setMode("login"); }}>
              <Text style={st.outlineBtnT}>Login</Text>
            </Pressable>
            <SocialCircles />
          </>
        )}

        {mode === "login" && (
          <>
            <Text style={[st.heading, { color: c.label }]}>Welcome back !</Text>

            <View style={[st.pillIn, { backgroundColor: c.fill, borderColor: c.sep }]}>
              <TextInput
                style={[st.input, { color: c.label }]}
                placeholder="Email"
                placeholderTextColor={c.label2}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={[st.pillIn, { backgroundColor: c.fill, borderColor: c.sep }]}>
              <TextInput
                style={[st.input, { color: c.label }]}
                placeholder="Password"
                placeholderTextColor={c.label2}
                secureTextEntry={!showPw}
                value={password}
                onChangeText={setPassword}
              />
              <Pressable hitSlop={8} onPress={() => setShowPw((v) => !v)} accessibilityLabel="Toggle password visibility">
                <Ionicons name={showPw ? "eye-off-outline" : "eye-outline"} size={19} color="#8E8E93" />
              </Pressable>
            </View>

            <View style={st.metaRow}>
              <Pressable style={st.rememberRow} onPress={() => setRemember((v) => !v)}>
                <Ionicons
                  name={remember ? "radio-button-on" : "radio-button-off"}
                  size={17}
                  color={remember ? AMBER : "#8E8E93"}
                />
                <Text style={st.metaText}>Remember me</Text>
              </Pressable>
              <Pressable onPress={forgotPassword}>
                <Text style={st.metaLink}>Forget password?</Text>
              </Pressable>
            </View>

            {msg && (
              <Text style={[st.msg, { color: msg.ok ? "#1E9E4A" : "#C0392B" }]}>{msg.text}</Text>
            )}

            <LiquidGlass style={st.glassCta}>
              <Pressable style={st.glassCtaBtn} onPress={signInEmail} disabled={busy}>
                {busy ? <ActivityIndicator color={c.label} /> : <Text style={[st.outlineBtnT, { color: c.label }]}>Login</Text>}
              </Pressable>
            </LiquidGlass>

            <View style={st.switchRow}>
              <Text style={st.switchLabel}>New user? </Text>
              <Pressable onPress={() => { setMsg(null); setMode("signup"); }}>
                <Text style={st.switchLink}>Sign Up</Text>
              </Pressable>
            </View>

            <SocialCircles />
          </>
        )}

        {mode === "signup" && (
          <>
            <Text style={st.heading}>Create Account</Text>

            <View style={st.pillIn}>
              <TextInput
                style={st.input}
                placeholder="Full name"
                placeholderTextColor="#8E8E93"
                value={name}
                onChangeText={setName}
              />
            </View>

            <View style={st.pillIn}>
              <TextInput
                style={st.input}
                placeholder="Email"
                placeholderTextColor="#8E8E93"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={st.pillIn}>
              <TextInput
                style={st.input}
                placeholder="Password (6+ characters)"
                placeholderTextColor="#8E8E93"
                secureTextEntry={!showPw}
                value={password}
                onChangeText={setPassword}
              />
              <Pressable hitSlop={8} onPress={() => setShowPw((v) => !v)}>
                <Ionicons name={showPw ? "eye-off-outline" : "eye-outline"} size={19} color="#8E8E93" />
              </Pressable>
            </View>

            {msg && (
              <Text style={[st.msg, { color: msg.ok ? "#1E9E4A" : "#C0392B" }]}>{msg.text}</Text>
            )}

            <Pressable style={st.solidBtn} onPress={signUpEmail} disabled={busy}>
              {busy ? <ActivityIndicator color={DARK} /> : <Text style={st.solidBtnT}>Create Account</Text>}
            </Pressable>

            <View style={st.switchRow}>
              <Text style={st.switchLabel}>Already have an account? </Text>
              <Pressable onPress={() => { setMsg(null); setMode("login"); }}>
                <Text style={st.switchLink}>Login</Text>
              </Pressable>
            </View>

            <SocialCircles />
          </>
        )}

        {mode === "phone" && (
          <>
            <Text style={st.heading}>Phone Login</Text>
            {!sent ? (
              <>
                <View style={st.pillIn}>
                  <TextInput
                    style={st.input}
                    placeholder="Mobile number (10 digits)"
                    placeholderTextColor="#8E8E93"
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={setPhone}
                    maxLength={10}
                  />
                </View>
                {msg && <Text style={[st.msg, { color: msg.ok ? "#1E9E4A" : "#C0392B" }]}>{msg.text}</Text>}
                <Pressable style={st.solidBtn} onPress={sendOtp} disabled={busy}>
                  {busy ? <ActivityIndicator color={DARK} /> : <Text style={st.solidBtnT}>Send OTP</Text>}
                </Pressable>
              </>
            ) : (
              <>
                <View style={st.pillIn}>
                  <TextInput
                    style={st.input}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#8E8E93"
                    keyboardType="number-pad"
                    value={otp}
                    onChangeText={setOtp}
                    maxLength={6}
                  />
                </View>
                {msg && <Text style={[st.msg, { color: msg.ok ? "#1E9E4A" : "#C0392B" }]}>{msg.text}</Text>}
                <Pressable style={st.solidBtn} onPress={verifyOtp} disabled={busy}>
                  {busy ? <ActivityIndicator color={DARK} /> : <Text style={st.solidBtnT}>Verify &amp; continue</Text>}
                </Pressable>
              </>
            )}
            <Pressable onPress={() => { setMsg(null); setSent(false); setMode("login"); }}>
              <Text style={st.backLink}>← Back to Login</Text>
            </Pressable>
          </>
        )}

        <Pressable onPress={browseGuest} style={{ marginTop: 2 }}>
          <Text style={st.guest}>Browse as guest</Text>
        </Pressable>

        <View style={st.indirectBrand}>
          <Text style={st.indirectText}>nfil3d.com · Made in India</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  hero: {
    backgroundColor: "#141418",
    overflow: "hidden",
    position: "relative",
  },
  skip: {
    position: "absolute",
    right: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    zIndex: 10,
  },
  skipInner: { flex: 1, alignItems: "center", justifyContent: "center" },
  slideCard: {
    paddingHorizontal: 22,
    paddingBottom: 52,
    justifyContent: "flex-end",
    overflow: "hidden",
    backgroundColor: "#141418",
  },
  slideOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(12, 12, 16, 0.52)",
  },
  slideInner: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    gap: 4,
  },
  slidePill: {
    alignSelf: "flex-start",
    backgroundColor: YELLOW,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 2,
  },
  slidePillT: { color: DARK, fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  slideTitle: { color: "#FFFFFF", fontSize: 18, fontWeight: "800", letterSpacing: -0.3 },
  slideSub: { color: "rgba(255,255,255,0.9)", fontSize: 12.5, fontWeight: "500" },
  slideDots: {
    position: "absolute",
    bottom: 28,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },
  slideDotsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  slideDot: { height: 5, borderRadius: 3 },
  bodySheet: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -22,
  },
  indirectBrand: {
    alignItems: "center",
    marginTop: 8,
    opacity: 0.48,
  },
  indirectText: {
    fontSize: 11,
    fontWeight: "600",
    color: MUTED,
    letterSpacing: 0.4,
  },
  heading: {
    fontSize: 21,
    fontWeight: "700",
    color: DARK,
    textAlign: "center",
    marginBottom: 4,
  },
  pillIn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: INPUT_BG,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.08)",
    height: 48,
    paddingHorizontal: 16,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14.5, color: DARK, padding: 0 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginTop: -2,
  },
  rememberRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 12, color: MUTED },
  metaLink: { fontSize: 12, color: MUTED, fontWeight: "600" },
  solidBtn: {
    height: 44,
    borderRadius: 999,
    backgroundColor: YELLOW,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  solidBtnT: { fontSize: 15, fontWeight: "700", color: DARK },
  glassCta: {
    height: 48,
    borderRadius: 999,
    marginTop: 2,
  },
  glassCtaBtn: { flex: 1, alignItems: "center", justifyContent: "center" },
  outlineBtn: {
    height: 44,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: AMBER,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  outlineBtnT: { fontSize: 15, fontWeight: "700", color: AMBER },
  switchRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 0 },
  switchLabel: { fontSize: 12, color: MUTED },
  switchLink: { fontSize: 12, fontWeight: "700", color: AMBER },
  socialBlock: { alignItems: "center", gap: 8, marginTop: 2 },
  orRow: { flexDirection: "row", alignItems: "center", gap: 10, width: "100%" },
  line: { flex: 1, height: 1, backgroundColor: "#E5E5EA" },
  or: { fontSize: 11.5, color: "#8E8E93", fontWeight: "600" },
  circleRow: { flexDirection: "row", gap: 14, alignItems: "center", justifyContent: "center" },
  circleGlass: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  circleBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  socialHint: { fontSize: 11.5, color: "#8E8E93" },
  backLink: { textAlign: "center", color: MUTED, fontWeight: "600", fontSize: 13.5, paddingVertical: 4 },
  guest: { textAlign: "center", color: AMBER, fontWeight: "700", fontSize: 13.5, textDecorationLine: "underline", paddingVertical: 4 },
  msg: { fontSize: 12.5, textAlign: "center", fontWeight: "600" },
});
