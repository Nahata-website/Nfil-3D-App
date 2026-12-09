// Theme-switched marketing banners, bundled with the app.
export const HERO = {
  ideas: {
    light: require("../assets/banners/hero-ideas-light.webp"),
    dark: require("../assets/banners/hero-ideas-dark.webp"),
  },
  design: {
    light: require("../assets/banners/hero-design-light.webp"),
    dark: require("../assets/banners/hero-design-dark.webp"),
  },
  imagination: {
    light: require("../assets/banners/hero-imagination-light.webp"),
    dark: require("../assets/banners/hero-imagination-dark.webp"),
  },
  printers: {
    light: require("../assets/banners/hero-printers-light.webp"),
    dark: require("../assets/banners/hero-printers.webp"),
  },
};
export type HeroKey = keyof typeof HERO;

export const QUIZ = {
  light: require("../assets/banners/quiz-light.webp"),
  dark: require("../assets/banners/quiz-dark.webp"),
};
export const GUEST = {
  light: require("../assets/banners/guest-light.webp"),
  dark: require("../assets/banners/guest-dark.webp"),
};
// Sign-in carousel (1290 × 1000 px each), shown in this order.
export const LOGIN_SLIDES = [
  { label: "Premium PLA+ filaments", image: require("../assets/banners/login-filaments.webp") },
  { label: "3D printers for every creator", image: require("../assets/banners/login-printers.webp") },
  { label: "3D pen kits", image: require("../assets/banners/login-pens.webp") },
];
export const LOGIN_ASPECT = 1290 / 1000;
// NFIL3D wordmark: ink version on light backgrounds, white version on dark.
export const LOGO = {
  light: require("../assets/brand/logo-ink.png"),
  dark: require("../assets/brand/logo-white.png"),
};
export const LOGO_ASPECT = 560 / 254;
