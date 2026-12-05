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
export const LOGIN = {
  light: require("../assets/banners/login-light.webp"),
  dark: require("../assets/banners/login-dark.webp"),
};
export const LOGO = {
  light: require("../assets/banners/logo-light.webp"),
  dark: require("../assets/banners/logo-dark.webp"),
};
