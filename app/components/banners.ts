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
