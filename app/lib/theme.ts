// Light/dark palettes. Screens call useColors() and build styles from it.
import { useStore } from "./store";

export type Palette = {
  bg: string; card: string; ph: string; sep: string;
  label: string; label2: string; accent: string; accentFg: string;
  good: string; bad: string; chipOn: string; chipOnFg: string;
};

const light: Palette = {
  bg: "#FFFFFF", card: "#FFFFFF", ph: "#F2F2F7", sep: "#ECECEF",
  label: "#0C0C0E", label2: "#6C6C70", accent: "#F7D347", accentFg: "#000000",
  good: "#1E9E4A", bad: "#C0392B", chipOn: "#000000", chipOnFg: "#FFFFFF",
};
const dark: Palette = {
  bg: "#0C0C0E", card: "#17171A", ph: "#F3F3F5", sep: "#2A2A2E",
  label: "#F2F2F4", label2: "#98989F", accent: "#F7D347", accentFg: "#000000",
  good: "#30D158", bad: "#FF6B5A", chipOn: "#F2F2F4", chipOnFg: "#111111",
};

export function useColors(): Palette {
  const theme = useStore((s) => s.theme);
  return theme === "dark" ? dark : light;
}
export function useIsDark() { return useStore((s) => s.theme) === "dark"; }
