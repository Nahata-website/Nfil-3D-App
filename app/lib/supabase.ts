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

export const GST_RATE = 0.18;
export const inr = (n: number) =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// prices stored GST-inclusive; show the ex-GST base by default (matches the demo)
export const exGst = (retail: number) => retail / (1 + GST_RATE);
