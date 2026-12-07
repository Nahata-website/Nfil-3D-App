// Global Plus Jakarta Sans typography. Loads the weights the UI uses and patches
// <Text>/<TextInput> so every label picks the right PlusJakartaSans family for its
// fontWeight automatically — no need to touch each screen's styles.
import { Platform, Text, TextInput, StyleSheet } from "react-native";
import { useFonts } from "expo-font";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";

export const FONT_MAP: Record<string, string> = {
  "100": "PlusJakartaSans_400Regular",
  "200": "PlusJakartaSans_400Regular",
  "300": "PlusJakartaSans_400Regular",
  "400": "PlusJakartaSans_400Regular",
  normal: "PlusJakartaSans_400Regular",
  "500": "PlusJakartaSans_500Medium",
  "600": "PlusJakartaSans_600SemiBold",
  "700": "PlusJakartaSans_700Bold",
  bold: "PlusJakartaSans_700Bold",
  "800": "PlusJakartaSans_800ExtraBold",
  "900": "PlusJakartaSans_800ExtraBold",
};

function familyFor(weight: unknown): string {
  return FONT_MAP[String(weight ?? "400")] ?? "PlusJakartaSans_400Regular";
}

let patched = false;
// Patch the default render of Text/TextInput once. We read the flattened
// style's fontWeight and inject the matching Plus Jakarta Sans family, then
// strip the numeric weight (custom fonts carry their own weight in the file).
function patch(Comp: any) {
  const orig = Comp.render;
  if (!orig) return;
  Comp.render = function (props: any, ref: any) {
    const el = orig.call(this, props, ref);
    const flat = StyleSheet.flatten(el.props.style) || {};
    const fam = familyFor(flat.fontWeight);
    return {
      ...el,
      props: {
        ...el.props,
        // react-native-web hands DOM elements a plain style object; an array crashes the web build.
        style: Platform.OS === "web"
          ? (typeof flat.fontFamily === "string" && /icon/i.test(flat.fontFamily)
              ? { ...flat }
              : { ...flat, fontFamily: fam, fontWeight: undefined })
          : [{ fontFamily: fam }, el.props.style, { fontWeight: undefined }],
      },
    };
  };
}

export function installFonts() {
  if (patched) return;
  patched = true;
  patch(Text as any);
  patch(TextInput as any);
}

export function useAppFonts() {
  return useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
}
