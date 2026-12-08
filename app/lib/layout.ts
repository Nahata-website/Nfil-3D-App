// Responsive breakpoints tuned for Phone (<768), iPad 9/10/11 Portrait (768–959), and iPad Landscape (>=960).
import { useWindowDimensions } from "react-native";

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 768;
  const isLandscape = width >= 960;

  const contentW = isLandscape
    ? Math.min(width - 64, 1040)
    : isTablet
      ? Math.min(width - 40, 780)
      : width;

  const px = isTablet ? 24 : width < 380 ? 16 : 20;
  const innerW = Math.max(260, contentW - px * 2);
  const cols = isLandscape ? 4 : isTablet ? 3 : 2;
  const gridGap = isTablet ? 14 : 12;
  const tileW = Math.floor((innerW - gridGap * (cols - 1)) / cols);

  const heroSize = isLandscape
    ? Math.min(420, Math.round(innerW * 0.44))
    : isTablet
      ? Math.min(340, Math.round(innerW * 0.47))
      : innerW;

  const dockMaxW = isTablet ? 480 : 390;

  return {
    width,
    height,
    isTablet,
    isLandscape,
    contentW,
    px,
    innerW,
    cols,
    gridGap,
    tileW,
    heroSize,
    dockMaxW,
  };
}
