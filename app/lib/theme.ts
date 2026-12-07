// Light/dark palettes. Screens call useColors() and build styles from it.
import { useStore } from "./store";

export type Palette = {
  bg: string; card: string; ph: string; sep: string;
  label: string; label2: string; accent: string; accentFg: string;
  good: string; bad: string; chipOn: string; chipOnFg: string;
  fill: string; glass: string; glassTint: "light" | "dark"; heart: string;
};

const light: Palette = {
  bg: "#FFFFFF", card: "#FFFFFF", ph: "#FFFFFF", sep: "#ECECEF",
  label: "#0C0C0E", label2: "#6C6C70", accent: "#F7D347", accentFg: "#000000",
  good: "#1E9E4A", bad: "#C0392B", chipOn: "#000000", chipOnFg: "#FFFFFF",
  fill: "rgba(120,120,128,0.12)", glass: "rgba(255,255,255,0.55)", glassTint: "light", heart: "#FF2D55",
};
const dark: Palette = {
  bg: "#0C0C0E", card: "#17171A", ph: "#FFFFFF", sep: "#2A2A2E",
  label: "#F2F2F4", label2: "#98989F", accent: "#F7D347", accentFg: "#000000",
  good: "#30D158", bad: "#FF6B5A", chipOn: "#F2F2F4", chipOnFg: "#111111",
  fill: "rgba(130,130,140,0.28)", glass: "rgba(12,12,14,0.55)", glassTint: "dark", heart: "#FF375F",
};

export function useColors(): Palette {
  const theme = useStore((s) => s.theme);
  return theme === "dark" ? dark : light;
}
export function useIsDark() { return useStore((s) => s.theme) === "dark"; }
