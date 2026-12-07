import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { supabase } from "../lib/supabase";
import { hydrate } from "../lib/store";
import { installFonts, useAppFonts } from "../lib/fonts";
import type { Session } from "@supabase/supabase-js";

installFonts();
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

  if (!fontsLoaded || !ready) return null;

  return <Stack screenOptions={{ headerShown: false }} />;
}
