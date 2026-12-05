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
    if (!ready) return;
    const inAuth = segments[0] === "login";
    if (!session && !inAuth) router.replace("/login");
    else if (session && inAuth) router.replace("/(tabs)");
  }, [session, ready, segments]);

  if (!fontsLoaded || !ready) return null;

  return <Stack screenOptions={{ headerShown: false }} />;
}
