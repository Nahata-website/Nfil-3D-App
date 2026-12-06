import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { supabase } from "../lib/supabase";
import { hydrate } from "../lib/store";
import { setSignedIn } from "../lib/auth";
import { installFonts, useAppFonts } from "../lib/fonts";
import type { Session } from "@supabase/supabase-js";

installFonts();
SplashScreen.preventAutoHideAsync().catch(() => {});

// Guest-first: the app opens on Home. Orders and address need an account, and
// add to cart / save / checkout ask for sign-in via requireAccount().
export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();
  const fontsReady = fontsLoaded || !!fontError;
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    hydrate();
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    }).catch(() => {}).finally(() => { if (active) setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (ready && fontsReady) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsReady]);

  useEffect(() => {
    if (!ready) return;
    const inAuth = segments[0] === "login";
    const account = !!session && !session.user.is_anonymous;
    setSignedIn(account);
    const protectedRoute = ["orders", "order", "address"].some((route) => route === segments[0]);
    if (!account && protectedRoute) router.replace("/login");
    // After signing in, return to what the user was doing (add to cart, save, checkout).
    else if (account && inAuth) {
      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)");
    }
  }, [router, session, ready, segments]);

  if (!fontsReady || !ready) return null;

  return <Stack screenOptions={{ headerShown: false }} />;
}
