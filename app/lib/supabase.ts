import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";
import { Platform } from "react-native";

const url = Constants.expoConfig?.extra?.supabaseUrl as string;
const anon = Constants.expoConfig?.extra?.supabaseAnonKey as string;

// Only the ANON key ships in the app. Service-role key stays server-side.
export const supabase = createClient(url, anon, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Web: pick up the session Google/email links return in the URL. Native apps handle it via deep links.
    detectSessionInUrl: Platform.OS === "web",
  },
});

// Web: after Google sign-in or an email link, Supabase returns the session in the URL
// (#access_token=...). Once supabase-js has read it, remove it from the address bar so
// tokens never end up in screenshots, shared links or browser history.
if (Platform.OS === "web" && typeof window !== "undefined") {
  const stripAuthHash = () => {
    const h = window.location.hash;
    if (h && /access_token=|refresh_token=|error_description=/.test(h)) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
  };
  // Run after supabase-js has read the URL, and again once the router has finished
  // its first navigation (expo-router re-applies the initial URL during startup).
  supabase.auth.getSession().then(() => {
    stripAuthHash();
    setTimeout(stripAuthHash, 800);
    setTimeout(stripAuthHash, 2500);
  });
  supabase.auth.onAuthStateChange(() => setTimeout(stripAuthHash, 800));
}

export const GST_RATE = 0.18;
export const inr = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// prices stored GST-inclusive; show the ex-GST base by default (matches the demo)
export const exGst = (retail: number) => retail / (1 + GST_RATE);
