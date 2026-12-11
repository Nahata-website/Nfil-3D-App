import { useEffect, useRef, useState } from "react";
import { Animated, AppState, Platform, StyleSheet, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { supabase } from "../lib/supabase";
import { hydrate, useStore } from "../lib/store";
import { installFonts, useAppFonts } from "../lib/fonts";
import WelcomeOverlay from "../components/WelcomeOverlay";
import type { Session } from "@supabase/supabase-js";

installFonts();

// Guests see the Sign in screen again this long after they last closed it.
// They can always skip it. Not shown mid-purchase or while editing details.
export const SIGN_IN_REMINDER_MS = 90_000;
const NO_REMINDER = ["login", "cart", "checkout", "address", "edit-profile", "success"];
SplashScreen.preventAutoHideAsync().catch(() => {});

// Auth gate: send signed-out users to /login, signed-in users to the tabs.
export default function RootLayout() {
  const [fontsLoaded] = useAppFonts();
  const theme = useStore((s) => s.theme);
  const prevTheme = useRef(theme);
  const fade = useRef(new Animated.Value(0)).current;
  const [fadeBg, setFadeBg] = useState("#FFFFFF");
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    hydrate();
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (ready && (Platform.OS === "web" || fontsLoaded)) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsLoaded]);

  const canRender = ready && (Platform.OS === "web" || fontsLoaded);

  useEffect(() => {
    // Wait until the navigator is rendered; redirecting earlier crashes expo-router.
    if (!canRender) return;
    const inAuth = segments[0] === "login";
    const account = !!session && !session.user.is_anonymous;
    if (!session && !inAuth) router.replace("/login");
    // Guests may open Sign in from Profile; only real accounts are sent away from it.
    else if (account && inAuth) router.replace("/(tabs)");
  }, [session, canRender, segments]);

  // Sign-in reminder for guests (anonymous sessions).
  const guest = !!session && !!session.user.is_anonymous;
  const lastClosed = useRef(Date.now());
  const here = segments[0] ?? "";
  const prev = useRef(here);
  useEffect(() => {
    if (prev.current === "login" && here !== "login") lastClosed.current = Date.now();
    prev.current = here;
  }, [here]);
  useEffect(() => {
    if (!guest || !ready || !fontsLoaded) return;
    const t = setInterval(() => {
      if (AppState.currentState !== "active") return;
      if (NO_REMINDER.includes(prev.current)) return;
      if (Date.now() - lastClosed.current < SIGN_IN_REMINDER_MS) return;
      lastClosed.current = Date.now();
      router.push("/login");
    }, 5_000);
    return () => clearInterval(t);
  }, [guest, ready, fontsLoaded]);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    if (document.getElementById("nfil-theme-transition")) return;
    const style = document.createElement("style");
    style.id = "nfil-theme-transition";
    style.textContent =
      "[role='button'], [role='tab'], [role='link'] { cursor: pointer; transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease, filter 180ms ease; } " +
      "[role='button']:hover, [role='tab']:hover { opacity: 0.94; } " +
      "[role='button']:active, [role='tab']:active, [role='link']:active { transform: scale(0.96); opacity: 0.88; } " +
      "[dir]:not([style*='ionicons']), input, textarea { font-family: 'PlusJakartaSans_500Medium', 'PlusJakartaSans_400Regular', sans-serif; }";
    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    if (prevTheme.current === theme) return;
    setFadeBg(theme === "light" ? "#F7D347" : "#3B82F6");
    prevTheme.current = theme;
    fade.setValue(0.16);
    Animated.timing(fade, { toValue: 0, duration: 360, useNativeDriver: true }).start();
  }, [theme, fade]);

  if (!canRender) return null;

  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
        {/* Sign in slides up over the app, so closing it returns the guest to where they were. */}
        <Stack.Screen name="login" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
      </Stack>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fadeBg, opacity: fade, zIndex: 99 }]} />
      {showWelcome && <WelcomeOverlay onDone={() => setShowWelcome(false)} />}
    </View>
  );
}
