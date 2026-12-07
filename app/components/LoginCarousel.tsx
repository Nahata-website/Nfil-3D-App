// Sign-in banners: Filaments → 3D Printers → 3D Pens, advancing every 3 s and
// looping seamlessly (a copy of the first slide sits at the end). Swiping pauses
// the auto-advance until the finger lifts.
import { useEffect, useRef, useState } from "react";
import { View, ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent } from "react-native";
import { Image } from "expo-image";
import { LOGIN_SLIDES } from "./banners";

const INTERVAL_MS = 3000;

export default function LoginCarousel({ width, height, dotColor }: { width: number; height: number; dotColor: string }) {
  const ref = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const pos = useRef(0);
  const dragging = useRef(false);
  const slides = [...LOGIN_SLIDES, LOGIN_SLIDES[0]];
  const n = LOGIN_SLIDES.length;

  useEffect(() => {
    const t = setInterval(() => {
      if (dragging.current || !width) return;
      const next = pos.current + 1;
      ref.current?.scrollTo({ x: next * width, animated: true });
    }, INTERVAL_MS);
    return () => clearInterval(t);
  }, [width]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.round(x / width);
    if (Math.abs(x - i * width) > 2) return; // still moving
    pos.current = i;
    if (i >= n) {
      // reached the copy of the first slide: jump back without animation
      pos.current = 0;
      ref.current?.scrollTo({ x: 0, animated: false });
      setIndex(0);
    } else setIndex(i);
  };

  return (
    <View>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={() => { dragging.current = true; }}
        onScrollEndDrag={() => { dragging.current = false; }}
        style={{ width, height }}
      >
        {slides.map((s, i) => (
          <Image key={i} source={s.image} accessibilityLabel={s.label} style={{ width, height }} contentFit="cover" />
        ))}
      </ScrollView>
      <View style={styles.dots} pointerEvents="none">
        {LOGIN_SLIDES.map((s, i) => (
          <View key={s.label} style={[styles.dot, { backgroundColor: dotColor, opacity: i === index ? 1 : 0.3, width: i === index ? 18 : 6 }]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, paddingVertical: 10 },
  dot: { height: 6, borderRadius: 3 },
});
