// Global Poppins typography. Loads the weights the UI uses and patches
// <Text>/<TextInput> so every label picks the right Poppins family for its
// fontWeight automatically — no need to touch each screen's styles.
import { Platform, Text, TextInput, StyleSheet } from "react-native";
import { useFonts } from "expo-font";
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
} from "@expo-google-fonts/poppins";

export const FONT_MAP: Record<string, string> = {
  "100": "Poppins_400Regular",
  "200": "Poppins_400Regular",
  "300": "Poppins_400Regular",
  "400": "Poppins_400Regular",
  normal: "Poppins_400Regular",
  "500": "Poppins_500Medium",
  "600": "Poppins_600SemiBold",
  "700": "Poppins_700Bold",
  bold: "Poppins_700Bold",
  "800": "Poppins_800ExtraBold",
  "900": "Poppins_800ExtraBold",
};

function familyFor(weight: unknown): string {
  return FONT_MAP[String(weight ?? "400")] ?? "Poppins_400Regular";
}

let patched = false;
// Patch the default render of Text/TextInput once. We read the flattened
// style's fontWeight and inject the matching Poppins family, then strip the
// numeric weight (custom fonts carry their own weight in the file).
function patch(Comp: any) {
  const orig = Comp.render;
  if (!orig) return;
  Comp.render = function (props: any, ref: any) {
    const el = orig.call(this, props, ref);
    const flat = StyleSheet.flatten(el.props.style) || {};
    const fam = familyFor(flat.fontWeight);
    // Web: react-native-web hands DOM elements a plain style object, so an
    // array here crashes the page. Merge into one object instead.
    const style = Platform.OS === "web"
      ? { fontFamily: fam, ...flat, fontWeight: undefined } // icon fonts keep their own family
      : [{ fontFamily: fam }, el.props.style, { fontWeight: undefined }];
    return { ...el, props: { ...el.props, style } };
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
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });
}
