import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { supabase } from "../lib/supabase";
import { hydrate } from "../lib/store";
import { installFonts, useAppFonts } from "../lib/fonts";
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
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    hydrate();
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (ready && fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsLoaded]);

  useEffect(() => {
    // Wait until the navigator is rendered; redirecting earlier crashes expo-router.
    if (!ready || !fontsLoaded) return;
    const inAuth = segments[0] === "login";
    const account = !!session && !session.user.is_anonymous;
    if (!session && !inAuth) router.replace("/login");
    // Guests may open Sign in from Profile; only real accounts are sent away from it.
    else if (account && inAuth) router.replace("/(tabs)");
  }, [session, ready, fontsLoaded, segments]);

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

  if (!fontsLoaded || !ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Sign in slides up over the app, so closing it returns the guest to where they were. */}
      <Stack.Screen name="login" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
    </Stack>
  );
}
