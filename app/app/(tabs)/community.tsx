// Community: N-Fil3D Print India Challenge 2026 (#NFil3DPIC2026) — Visual photo cards, click-to-expand accordions & detail modal.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  Linking,
  Share,
  Modal,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors, useIsDark } from "../../lib/theme";
import { useLayout } from "../../lib/layout";
import Header, { HEADER_H } from "../../components/Header";
import { HERO, LOGIN_SLIDES } from "../../components/banners";

type SubTab = "Feed" | "Register" | "Leaderboard" | "Rules";

type ProjectComment = {
  id: string;
  user: string;
  text: string;
  time: string;
};

type EntryItem = {
  id: string;
  title: string;
  creator: string;
  handle: string;
  city: string;
  material: string;
  week: 1 | 2;
  judgesRank: number;
  likes: number;
  liked?: boolean;
  boosts: number;
  boosted?: boolean;
  fires: number;
  fired?: boolean;
  comments: ProjectComment[];
  image: any;
  tag: string;
  badgeLabel?: string;
};

type RegistrationData = {
  registered: boolean;
  interested: boolean;
  entryType: "Individual" | "Group";
  name: string;
  groupSize: string;
  city: string;
  instagram: string;
  orderId: string;
  material: string;
  reelUrl: string;
  tasks: {
    follow: boolean;
    likeComment: boolean;
    tag5Friends: boolean;
    shareStory: boolean;
    tagBrands: boolean;
  };
};

const STORAGE_REG = "nfil3d_pic2026_reg_v1";
const STORAGE_LIKES = "nfil3d_pic2026_likes_v2";
const STORAGE_SOCIAL = "nfil3d_pic2026_social_v1";

const BURST_PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 42 + (i % 3) * 26;
  const colors = ["#F7D347", "#FF521B", "#10B981", "#3B82F6", "#D6409F", "#FFFFFF"];
  return {
    dx: Math.cos(angle) * dist,
    dy: Math.sin(angle) * dist - 6,
    rot: ((i % 2 === 0 ? 1 : -1) * (140 + i * 25)) + "deg",
    size: 6 + (i % 3) * 2,
    color: colors[i % colors.length],
    round: i % 3 === 0,
  };
});

const DEFAULT_REG: RegistrationData = {
  registered: false,
  interested: false,
  entryType: "Individual",
  name: "",
  groupSize: "1",
  city: "",
  instagram: "",
  orderId: "",
  material: "HS PLA+",
  reelUrl: "",
  tasks: {
    follow: false,
    likeComment: false,
    tag5Friends: false,
    shareStory: false,
    tagBrands: false,
  },
};

const INITIAL_ENTRIES: EntryItem[] = [
  {
    id: "e1",
    title: "Articulated Deadpool Print",
    creator: "Aarav Mehta",
    handle: "@aarav.prints",
    city: "Mumbai",
    material: "HS PLA+ Crimson & Black",
    week: 2,
    judgesRank: 1,
    likes: 418,
    boosts: 29,
    fires: 64,
    badgeLabel: "🔥 HighLevel",
    comments: [
      { id: "cm1", user: "@meera_3d", text: "Layer lines are invisible! What nozzle temp did you run?", time: "12m ago" },
      { id: "cm2", user: "@kabir_fpv", text: "Clean articulation on the joints 👏", time: "28m ago" },
    ],
    image: { uri: "https://nfil3d.com/wp-content/uploads/2025/09/Untitled-design-5.png" },
    tag: "Wk 2 #1",
  },
  {
    id: "e2",
    title: "Low-Poly Origami Panda",
    creator: "Team SkyForge",
    handle: "@skyforge_3d",
    city: "Bengaluru",
    material: "Matte PLA+ Terracotta",
    week: 2,
    judgesRank: 2,
    likes: 389,
    boosts: 19,
    fires: 42,
    badgeLabel: "🏆 Top 10",
    comments: [
      { id: "cm3", user: "@aarav.prints", text: "That terracotta matte finish looks super crisp!", time: "1h ago" },
    ],
    image: { uri: "https://nfil3d.com/wp-content/uploads/2025/09/Untitled-design-2.jpg" },
    tag: "Wk 2 Top 10",
  },
  {
    id: "e3",
    title: "Sonic Speed Figure",
    creator: "Riya Verma",
    handle: "@riya.makes",
    city: "Pune",
    material: "Silk PLA+ Cobalt Blue",
    week: 1,
    judgesRank: 3,
    likes: 342,
    boosts: 14,
    fires: 31,
    badgeLabel: "⚡ Silk PLA+",
    comments: [
      { id: "cm4", user: "@neha.cad", text: "Zero stringing on the spikes, love it!", time: "3h ago" },
    ],
    image: { uri: "https://nfil3d.com/wp-content/uploads/2025/09/Untitled-design-5.jpg" },
    tag: "Wk 1 Winner",
  },
  {
    id: "e4",
    title: "RC Excavator Assembly",
    creator: "Kabir Singh",
    handle: "@kabir_fpv",
    city: "Delhi",
    material: "Carbon Fiber PETG",
    week: 1,
    judgesRank: 4,
    likes: 295,
    boosts: 11,
    fires: 27,
    badgeLabel: "⚙️ Functional",
    comments: [],
    image: { uri: "https://nfil3d.com/wp-content/uploads/2025/09/Untitled-design-4.png" },
    tag: "Wk 1 Top 10",
  },
  {
    id: "e5",
    title: "Turbo 3DBenchy Remix",
    creator: "Neha Kulkarni",
    handle: "@neha.cad",
    city: "Hyderabad",
    material: "TPU 95A & PLA+",
    week: 2,
    judgesRank: 5,
    likes: 251,
    boosts: 8,
    fires: 18,
    badgeLabel: "🚀 Speed Print",
    comments: [],
    image: { uri: "https://nfil3d.com/wp-content/uploads/2025/09/Untitled-design-3.png" },
    tag: "Wk 2 Top 10",
  },
  {
    id: "e6",
    title: "Dual-Print Labubu Duo",
    creator: "Rohan Das",
    handle: "@rohan_3dpen",
    city: "Kolkata",
    material: "N-Fil3D PLA+ Pastel",
    week: 1,
    judgesRank: 6,
    likes: 214,
    boosts: 6,
    fires: 15,
    badgeLabel: "🎨 Pastel",
    comments: [],
    image: { uri: "https://nfil3d.com/wp-content/uploads/2025/09/Untitled-design-8.png" },
    tag: "Wk 1 Top 10",
  },
];

const LIVE_UPDATES = [
  {
    id: "u1",
    badge: "WEEK 2 TOP 10",
    color: "#FF521B",
    title: "10 finalists shortlisted — Vote now",
    detail: "Panel shortlisted 10 prints for Week 2. Your Instagram & app likes count for 50% of the final score.",
  },
  {
    id: "u2",
    badge: "ENGAGEMENT",
    color: "#D6409F",
    title: "₹5,100 + 5×₹1,000 story rewards active",
    detail: "Follow @nfil3d, comment, tag 5 friends, and repost to your story with @nfil3d & #NFil3DPIC2026.",
  },
  {
    id: "u3",
    badge: "MILESTONE",
    color: "#10B981",
    title: "342+ entries toward 1,000 goal",
    detail: "Individual & group entries open 1–31 July. Show your N-Fil3D spool in every reel or carousel.",
  },
];

const JUDGES = [
  { name: "Karan Sethi", role: "Lead Design & Maker Judge" },
  { name: "Shraddha Mamidala", role: "Creative & Product Jury" },
  { name: "Prof. of Design", role: "Industrial & Academic Panel" },
  { name: "Architect (Ar.)", role: "Form & Structure" },
  { name: "Automotive Designer", role: "Engineering & Finish" },
];

const RUBRIC = [
  { label: "Creativity & Design", pct: 30, color: "#FF521B" },
  { label: "Print Quality & Finish", pct: 30, color: "#10B981" },
  { label: "Technical Difficulty", pct: 20, color: "#3B82F6" },
  { label: "Presentation & Story", pct: 20, color: "#D6409F" },
];

const TIMELINE = [
  { date: "May 1 – Jun 30", title: "Promo, Makerspaces & Registrations" },
  { date: "Jul 1 – Jul 31", title: "Challenge Month + Weekly Top 10" },
  { date: "Aug 15", title: "Grand Winner & 7 Prizes Announced" },
  { date: "Aug 30", title: "₹1,10,100 Prize Payouts" },
];

export default function CommunityTab() {
  const c = useColors();
  const dark = useIsDark();
  const insets = useSafeAreaInsets();

  const bCard = dark
    ? { backgroundColor: "#000000", borderColor: "rgba(255,255,255,0.12)" }
    : { backgroundColor: "#FFFFFF", borderColor: "rgba(20,20,24,0.10)" };
  const bTitleColor = dark ? "#FFFFFF" : "#141418";
  const bSubColor = dark ? "rgba(255,255,255,0.85)" : "rgba(20,20,24,0.68)";
  const bHashColor = dark ? "#F7D347" : "#B45309";
  const bChipBg = dark ? "rgba(255,255,255,0.14)" : "rgba(20,20,24,0.05)";
  const bChipVal = dark ? "#F7D347" : "#141418";
  const bChipLbl = dark ? "rgba(255,255,255,0.8)" : "rgba(20,20,24,0.62)";
  const bSecBg = dark ? "rgba(255,255,255,0.18)" : "rgba(20,20,24,0.07)";
  const bSecFg = dark ? "#FFFFFF" : "#141418";
  const { contentW, px, innerW, tileW, gridGap } = useLayout();
  const cardW = tileW;

  const [subTab, setSubTab] = useState<SubTab>("Feed");
  const [selectedWeek, setSelectedWeek] = useState<0 | 1 | 2>(0);
  const [entries, setEntries] = useState<EntryItem[]>(INITIAL_ENTRIES);
  const [reg, setReg] = useState<RegistrationData>(DEFAULT_REG);

  const [expandedUpdate, setExpandedUpdate] = useState<string | null>(null);
  const [expandedRule, setExpandedRule] = useState<string | null>("rubric");
  const [tasksOpen, setTasksOpen] = useState(true);
  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [commentEntryId, setCommentEntryId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postMaterial, setPostMaterial] = useState("NFIL3D HS PLA+");
  const [postPhoto, setPostPhoto] = useState<string | null>(null);
  const [selectedMaker, setSelectedMaker] = useState<string | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState("You're in! #NFil3DPIC2026 live updates enabled");
  const [heroIdx, setHeroIdx] = useState(0);
  const bannerScrollRef = useRef<ScrollView>(null);
  const bannerW = innerW;

  useEffect(() => {
    const t = setInterval(() => {
      setHeroIdx((prev) => {
        const next = (prev + 1) % 4;
        bannerScrollRef.current?.scrollTo({ x: next * bannerW, animated: true });
        return next;
      });
    }, 4000);
    return () => clearInterval(t);
  }, [bannerW]);

  const btnScale = useRef(new Animated.Value(1)).current;
  const ringAnim = useRef(new Animated.Value(0)).current;
  const burstAnim = useRef(new Animated.Value(0)).current;
  const toastAnim = useRef(new Animated.Value(0)).current;
  const submitScale = useRef(new Animated.Value(1)).current;
  const submitBurst = useRef(new Animated.Value(0)).current;

  const handleToggleInterested = () => {
    const nextInterested = !reg.interested;
    saveReg({ ...reg, interested: nextInterested });

    if (nextInterested) {
      btnScale.setValue(0.84);
      ringAnim.setValue(0);
      burstAnim.setValue(0);
      toastAnim.setValue(0);
      setShowToast(true);

      Animated.parallel([
        Animated.sequence([
          Animated.spring(btnScale, { toValue: 1.18, friction: 4, tension: 240, useNativeDriver: true }),
          Animated.spring(btnScale, { toValue: 1, friction: 6, tension: 180, useNativeDriver: true }),
        ]),
        Animated.timing(ringAnim, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(burstAnim, { toValue: 1, duration: 850, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.sequence([
          Animated.spring(toastAnim, { toValue: 1, friction: 6, tension: 140, useNativeDriver: true }),
          Animated.delay(1700),
          Animated.timing(toastAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]),
      ]).start(() => setShowToast(false));
    } else {
      Animated.sequence([
        Animated.timing(btnScale, { toValue: 0.92, duration: 90, useNativeDriver: true }),
        Animated.spring(btnScale, { toValue: 1, friction: 6, useNativeDriver: true }),
      ]).start();
    }
  };

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_REG)
      .then((raw) => {
        if (raw) setReg({ ...DEFAULT_REG, ...JSON.parse(raw) });
      })
      .catch(() => {});
    AsyncStorage.getItem(STORAGE_LIKES)
      .then((raw) => {
        if (raw) {
          const likedMap: Record<string, boolean> = JSON.parse(raw);
          setEntries((prev) =>
            prev.map((e) => (likedMap[e.id] ? { ...e, liked: true, likes: e.likes + 1 } : e))
          );
        }
      })
      .catch(() => {});
  }, []);

  const saveReg = (next: RegistrationData) => {
    setReg(next);
    AsyncStorage.setItem(STORAGE_REG, JSON.stringify(next)).catch(() => {});
  };

  const toggleTask = (key: keyof RegistrationData["tasks"]) => {
    saveReg({ ...reg, tasks: { ...reg.tasks, [key]: !reg.tasks[key] } });
  };

  const completedTasks = Object.values(reg.tasks).filter(Boolean).length;

  const toggleLike = (id: string) => {
    setEntries((prev) => {
      const next = prev.map((e) =>
        e.id === id
          ? { ...e, liked: !e.liked, likes: e.liked ? Math.max(0, e.likes - 1) : e.likes + 1 }
          : e
      );
      const map: Record<string, boolean> = {};
      next.forEach((e) => {
        if (e.liked) map[e.id] = true;
      });
      AsyncStorage.setItem(STORAGE_LIKES, JSON.stringify(map)).catch(() => {});
      return next;
    });
  };

  const rankedEntries = useMemo(() => {
    const byLikes = [...entries].sort((a, b) => b.likes - a.likes);
    return entries
      .map((e) => {
        const likeRank = byLikes.findIndex((x) => x.id === e.id) + 1;
        const judgesPts = Math.max(1, 11 - e.judgesRank);
        const likesPts = Math.max(1, 11 - likeRank);
        const finalScore = Number((0.5 * judgesPts + 0.5 * likesPts).toFixed(1));
        return { ...e, likeRank, judgesPts, likesPts, finalScore };
      })
      .sort((a, b) => b.finalScore - a.finalScore);
  }, [entries]);

  const weeklyFiltered = rankedEntries.filter(
    (e) => selectedWeek === 0 || e.week === selectedWeek
  );

  const toggleReaction = (id: string, kind: "boost" | "fire") => {
    setEntries((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e;
        if (kind === "boost") {
          return { ...e, boosted: !e.boosted, boosts: e.boosted ? Math.max(0, e.boosts - 1) : e.boosts + 1 };
        }
        return { ...e, fired: !e.fired, fires: e.fired ? Math.max(0, e.fires - 1) : e.fires + 1 };
      })
    );
  };

  const submitComment = () => {
    const txt = commentDraft.trim();
    if (!txt || !commentEntryId) return;
    const newComment: ProjectComment = {
      id: "cm-" + Date.now(),
      user: reg.instagram ? (reg.instagram.startsWith("@") ? reg.instagram : `@${reg.instagram}`) : "@maker_you",
      text: txt,
      time: "Just now",
    };
    setEntries((prev) =>
      prev.map((e) => (e.id === commentEntryId ? { ...e, comments: [newComment, ...e.comments] } : e))
    );
    setCommentDraft("");
  };

  const shareProject = async (item: EntryItem) => {
    try {
      await Share.share({
        message: `Check out "${item.title}" by ${item.handle} printed with ${item.material} on NFIL3D #NFil3DPIC2026!`,
      });
    } catch {}
  };

  const pickProjectPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.75,
    });
    if (!res.canceled && res.assets[0]) setPostPhoto(res.assets[0].uri);
  };

  const submitProject = () => {
    if (!postTitle.trim()) {
      Alert.alert("Project title required", "Enter a title for your 3D print project.");
      return;
    }
    const created: EntryItem = {
      id: "u-" + Date.now(),
      title: postTitle.trim(),
      creator: reg.name || "You",
      handle: reg.instagram ? (reg.instagram.startsWith("@") ? reg.instagram : `@${reg.instagram}`) : "@maker_you",
      city: reg.city || "India",
      material: postMaterial.trim() || "NFIL3D HS PLA+",
      week: 2,
      judgesRank: 4,
      likes: 1,
      liked: true,
      boosts: 1,
      boosted: true,
      fires: 1,
      fired: true,
      comments: [],
      image: postPhoto ? { uri: postPhoto } : require("../../assets/welcome/model.png"),
      tag: "New Project",
      badgeLabel: "✨ New Drop",
    };
    setEntries((prev) => [created, ...prev]);
    setPostTitle("");
    setPostPhoto(null);
    setPostModalOpen(false);
  };

  const activeEntry = rankedEntries.find((e) => e.id === activeEntryId) ?? null;
  const commentEntry = entries.find((e) => e.id === commentEntryId) ?? null;

  const handleSubmitRegistration = () => {
    if (!reg.name.trim() || !reg.instagram.trim() || !reg.orderId.trim()) {
      Animated.sequence([
        Animated.timing(submitScale, { toValue: 0.94, duration: 70, useNativeDriver: true }),
        Animated.spring(submitScale, { toValue: 1, friction: 4, useNativeDriver: true }),
      ]).start();
      Alert.alert("Required", "Enter Name, Instagram @handle, and N-Fil3D Order ID.");
      return;
    }
    const handle = reg.instagram.startsWith("@") ? reg.instagram.trim() : `@${reg.instagram.trim()}`;
    saveReg({ ...reg, instagram: handle, registered: true, interested: true });
    submitScale.setValue(0.88);
    submitBurst.setValue(0);
    toastAnim.setValue(0);
    setToastMsg("Registered for #NFil3DPIC2026! 🎉");
    setShowToast(true);
    Animated.parallel([
      Animated.sequence([
        Animated.spring(submitScale, { toValue: 1.08, friction: 4, tension: 220, useNativeDriver: true }),
        Animated.spring(submitScale, { toValue: 1, friction: 6, tension: 180, useNativeDriver: true }),
      ]),
      Animated.timing(submitBurst, { toValue: 1, duration: 850, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.spring(toastAnim, { toValue: 1, friction: 6, tension: 140, useNativeDriver: true }),
        Animated.delay(1900),
        Animated.timing(toastAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]),
    ]).start(() => setShowToast(false));
  };

  const shareChallenge = async () => {
    try {
      await Share.share({
        message:
          "Join N-Fil3D Print India Challenge 2026 (#NFil3DPIC2026) · ₹1,10,100 prizes! Tag @nfil3d.",
      });
      if (!reg.tasks.shareStory) toggleTask("shareStory");
    } catch {}
  };

  return (
    <View style={[st.root, { backgroundColor: c.bg }]}>
      <Header />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + HEADER_H + 10,
          paddingBottom: insets.bottom + 110,
          paddingHorizontal: px,
          maxWidth: contentW,
          width: "100%",
          alignSelf: "center",
        }}
      >
        {/* Top Title + Add Interested with Celebration Animation */}
        <View style={[st.topRow, { zIndex: 20 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[st.pageTitle, { color: c.label }]}>Community</Text>
            <Text style={{ color: c.label2, fontSize: 12 }}>#NFil3DPIC2026 · 1–31 July</Text>
          </View>
          <View style={st.interestWrap}>
            {/* Expanding glow ring */}
            <Animated.View
              pointerEvents="none"
              style={[
                st.interestRing,
                {
                  opacity: ringAnim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.75, 0] }),
                  transform: [
                    { scale: ringAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1.85] }) },
                  ],
                },
              ]}
            />
            {/* Radial confetti burst */}
            {BURST_PARTICLES.map((p, i) => (
              <Animated.View
                key={i}
                pointerEvents="none"
                style={{
                  position: "absolute",
                  width: p.size,
                  height: p.round ? p.size : p.size * 0.6,
                  borderRadius: p.round ? p.size / 2 : 2,
                  backgroundColor: p.color,
                  opacity: burstAnim.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }),
                  transform: [
                    { translateX: burstAnim.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
                    { translateY: burstAnim.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
                    { rotate: burstAnim.interpolate({ inputRange: [0, 1], outputRange: ["0deg", p.rot] }) },
                    { scale: burstAnim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.2, 0.5] }) },
                  ],
                }}
              />
            ))}
            <Animated.View style={{ transform: [{ scale: btnScale }] }}>
              <Pressable
                onPress={handleToggleInterested}
                style={[
                  st.interestBtn,
                  {
                    backgroundColor: reg.interested ? "#10B981" : c.card,
                    borderColor: reg.interested ? "#10B981" : c.sep,
                  },
                ]}
              >
                <Ionicons
                  name={reg.interested ? "checkmark-circle" : "star-outline"}
                  size={14}
                  color={reg.interested ? "#FFF" : c.label}
                />
                <Text style={{ color: reg.interested ? "#FFF" : c.label, fontSize: 12, fontWeight: "700" }}>
                  {reg.interested ? "Interested ✓" : "Add Interested"}
                </Text>
              </Pressable>
            </Animated.View>
          </View>
        </View>

        {/* 4-Slide Competition Banner Carousel */}
        <View style={{ marginBottom: 14 }}>
          <ScrollView
            ref={bannerScrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / bannerW);
              setHeroIdx(Math.max(0, Math.min(3, i)));
            }}
            style={{ borderRadius: 20, overflow: "hidden" }}
          >
            {/* Slide 1: Grand Prize Pool */}
            <View style={[st.heroCard, bCard, { width: bannerW, marginBottom: 0 }]}>
              <View style={st.heroContent}>
                <View style={st.rowBetween}>
                  <View style={st.livePill}>
                    <View style={st.liveDot} />
                    <Text style={st.livePillT}>₹1,10,100 PRIZE POOL</Text>
                  </View>
                  <Text style={[st.hashT, { color: bHashColor }]}>7 WINNERS</Text>
                </View>
                <Text style={[st.heroTitle, { color: bTitleColor }]}>Print India Challenge 2026</Text>
                <View style={st.prizeRow}>
                  <View style={[st.prizeChip, { backgroundColor: bChipBg }]}>
                    <Text style={[st.prizeVal, { color: bChipVal }]}>₹1,00,000</Text>
                    <Text style={[st.prizeLbl, { color: bChipLbl }]}>Grand</Text>
                  </View>
                  <View style={[st.prizeChip, { backgroundColor: bChipBg }]}>
                    <Text style={[st.prizeVal, { color: bChipVal }]}>₹5,100</Text>
                    <Text style={[st.prizeLbl, { color: bChipLbl }]}>Top Engage</Text>
                  </View>
                  <View style={[st.prizeChip, { backgroundColor: bChipBg }]}>
                    <Text style={[st.prizeVal, { color: bChipVal }]}>5×₹1,000</Text>
                    <Text style={[st.prizeLbl, { color: bChipLbl }]}>Share</Text>
                  </View>
                </View>
                <View style={st.heroActions}>
                  <Pressable style={st.heroPrimaryBtn} onPress={() => setSubTab("Register")}>
                    <Text style={st.heroPrimaryT}>{reg.registered ? "My Pass ✓" : "Register"}</Text>
                  </Pressable>
                  <Pressable style={[st.heroSecBtn, { backgroundColor: bSecBg }]} onPress={shareChallenge}>
                    <Ionicons name="share-social-outline" size={15} color={bSecFg} />
                  </Pressable>
                  <Pressable
                    style={[st.heroSecBtn, { backgroundColor: bSecBg }]}
                    onPress={() => Linking.openURL("https://www.instagram.com/nfil3d/")}
                  >
                    <Ionicons name="logo-instagram" size={15} color={bSecFg} />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Slide 2: 50% Judges + 50% Audience Vote */}
            <View style={[st.heroCard, bCard, { width: bannerW, marginBottom: 0 }]}>
              <View style={st.heroContent}>
                <View style={st.rowBetween}>
                  <View style={[st.livePill, { backgroundColor: "#3B82F6" }]}>
                    <Text style={st.livePillT}>FAIR 10-PT SCORING</Text>
                  </View>
                  <Text style={[st.hashT, { color: bHashColor }]}>50 / 50 SPLIT</Text>
                </View>
                <Text style={[st.heroTitle, { color: bTitleColor }]}>50% Judges + 50% Audience</Text>
                <Text style={[st.heroBannerSub, { color: bSubColor }]}>
                  Expert panel (Karan Sethi, Shraddha Mamidala &amp; 3 design leaders) + live community votes.
                </Text>
                <View style={st.heroActions}>
                  <Pressable style={st.heroPrimaryBtn} onPress={() => setSubTab("Leaderboard")}>
                    <Text style={st.heroPrimaryT}>Vote Top 10 →</Text>
                  </Pressable>
                  <Pressable style={[st.heroSecBtn, { backgroundColor: bSecBg }]} onPress={() => setSubTab("Rules")}>
                    <Text style={[st.heroSecT, { color: bSecFg }]}>Judges</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Slide 3: Weekly Top 10 & Story Rewards */}
            <View style={[st.heroCard, bCard, { width: bannerW, marginBottom: 0 }]}>
              <View style={st.heroContent}>
                <View style={st.rowBetween}>
                  <View style={[st.livePill, { backgroundColor: "#D6409F" }]}>
                    <Text style={st.livePillT}>WEEKLY TOP 10</Text>
                  </View>
                  <Text style={[st.hashT, { color: bHashColor }]}>ENGAGEMENT PRIZES</Text>
                </View>
                <Text style={[st.heroTitle, { color: bTitleColor }]}>Tag 5 Friends &amp; Repost</Text>
                <Text style={[st.heroBannerSub, { color: bSubColor }]}>
                  Follow @nfil3d, comment, tag 5 friends, and repost to Story for ₹5,100 + 5×₹1,000!
                </Text>
                <View style={st.heroActions}>
                  <Pressable style={st.heroPrimaryBtn} onPress={() => setSubTab("Register")}>
                    <Text style={st.heroPrimaryT}>Checklist ({completedTasks}/5)</Text>
                  </Pressable>
                  <Pressable style={[st.heroSecBtn, { backgroundColor: bSecBg }]} onPress={shareChallenge}>
                    <Ionicons name="share-social-outline" size={15} color={bSecFg} />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Slide 4: Spool Proof & 1,000+ Entries */}
            <View style={[st.heroCard, bCard, { width: bannerW, marginBottom: 0 }]}>
              <View style={st.heroContent}>
                <View style={st.rowBetween}>
                  <View style={[st.livePill, { backgroundColor: "#10B981" }]}>
                    <Text style={st.livePillT}>1,000+ ENTRIES GOAL</Text>
                  </View>
                  <Text style={[st.hashT, { color: bHashColor }]}>1–31 JULY</Text>
                </View>
                <Text style={[st.heroTitle, { color: bTitleColor }]}>Show Your N-Fil3D Spool</Text>
                <Text style={[st.heroBannerSub, { color: bSubColor }]}>
                  Post your 3D print reel/carousel on Instagram with the N-Fil3D spool visible &amp; Order ID proof.
                </Text>
                <View style={st.heroActions}>
                  <Pressable style={st.heroPrimaryBtn} onPress={() => setSubTab("Register")}>
                    <Text style={st.heroPrimaryT}>Submit Entry →</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Banner Dots */}
          <View style={st.dotRow}>
            {[0, 1, 2, 3].map((i) => (
              <Pressable
                key={i}
                onPress={() => {
                  setHeroIdx(i);
                  bannerScrollRef.current?.scrollTo({ x: i * bannerW, animated: true });
                }}
                style={[
                  st.dot,
                  {
                    width: heroIdx === i ? 18 : 6,
                    backgroundColor: heroIdx === i ? "#F7D347" : c.sep,
                  },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Segmented Sub-tabs (clean Common Region track) */}
        <View style={[st.segTrack, { backgroundColor: c.fill }]}>
          {(["Feed", "Register", "Leaderboard", "Rules"] as SubTab[]).map((t) => {
            const active = subTab === t;
            return (
              <Pressable
                key={t}
                onPress={() => setSubTab(t)}
                style={[
                  st.segPill,
                  active && { backgroundColor: c.card, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
                ]}
              >
                <Text numberOfLines={1} style={{ color: active ? c.label : c.label2, fontSize: 12.5, fontWeight: active ? "800" : "600" }}>
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* TAB 1: DESIGNERS-STYLE SOCIAL FEED (Maker Stories + Project Cards + Likes/Comments/Share) */}
        {subTab === "Feed" && (
          <View style={{ gap: 20 }}>
            {/* Top Maker Stories Strip (Live Makers + Circular Story Rings) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 14, paddingVertical: 6, alignItems: "flex-start" }}
            >
              <Pressable
                onPress={() => setSelectedMaker(null)}
                style={({ pressed }) => [st.storyItem, pressed && { transform: [{ scale: 0.94 }] }]}
              >
                <View style={[st.liveMakersRing, !selectedMaker && { borderColor: "#6366F1" }]}>
                  <View style={st.liveAvatarStack}>
                    <View style={[st.stackAvatar, { backgroundColor: "#FF521B", zIndex: 3 }]}>
                      <Text style={st.stackAvT}>A</Text>
                    </View>
                    <View style={[st.stackAvatar, { backgroundColor: "#3B82F6", marginLeft: -10, zIndex: 2 }]}>
                      <Text style={st.stackAvT}>S</Text>
                    </View>
                    <View style={[st.stackAvatar, { backgroundColor: "#10B981", marginLeft: -10, zIndex: 1 }]}>
                      <Text style={st.stackAvT}>R</Text>
                    </View>
                  </View>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#3B82F6" }} />
                  <Text style={[st.storyLbl, { color: c.label }]}>Live Makers</Text>
                </View>
              </Pressable>

              {rankedEntries.map((m) => {
                const active = selectedMaker === m.handle;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => setSelectedMaker(active ? null : m.handle)}
                    style={({ pressed }) => [st.storyItem, pressed && { transform: [{ scale: 0.94 }] }]}
                  >
                    <View style={[st.storyRing, active && { borderColor: "#FF521B", borderWidth: 2.5 }]}>
                      <Image source={m.image} style={st.storyAvImg} contentFit="cover" />
                    </View>
                    <Text numberOfLines={1} style={[st.storyLbl, { color: active ? "#FF521B" : c.label2 }]}>
                      {m.handle.replace("@", "")}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Maker Projects Feed */}
            <View style={{ gap: 18 }}>
              <View style={st.rowBetween}>
                <Text style={[st.secTitle, { color: c.label }]}>Maker Projects</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  {([0, 1, 2] as const).map((w) => (
                    <Pressable
                      key={w}
                      onPress={() => setSelectedWeek(w)}
                      style={[
                        st.wkPill,
                        { backgroundColor: selectedWeek === w ? "#F7D347" : c.fill },
                      ]}
                    >
                      <Text style={{ color: selectedWeek === w ? "#141418" : c.label2, fontSize: 11, fontWeight: "700" }}>
                        {w === 0 ? "All" : `Wk ${w}`}
                      </Text>
                    </Pressable>
                  ))}
                  <Pressable
                    onPress={() => setPostModalOpen(true)}
                    style={({ pressed }) => [st.postProjBtn, pressed && { transform: [{ scale: 0.95 }] }]}
                  >
                    <Ionicons name="add" size={14} color="#FFFFFF" />
                    <Text style={st.postProjBtnT}>Post</Text>
                  </Pressable>
                </View>
              </View>

              {(selectedMaker ? weeklyFiltered.filter((x) => x.handle === selectedMaker) : weeklyFiltered).map((item, idx) => (
                <View key={item.id} style={st.socialCard}>
                  {/* Author Header Row */}
                  <View style={st.rowBetween}>
                    <Pressable onPress={() => setActiveEntryId(item.id)} style={{ flexDirection: "row", alignItems: "center", gap: 9, flex: 1 }}>
                      <View style={[st.authorAv, { backgroundColor: c.fill }]}>
                        <Image source={item.image} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text numberOfLines={1} style={{ color: c.label, fontSize: 13.5, fontWeight: "700" }}>
                          {item.handle.replace("@", "")}
                        </Text>
                        <Text numberOfLines={1} style={{ color: c.label2, fontSize: 11 }}>
                          {item.city} · {item.material}
                        </Text>
                      </View>
                    </Pressable>
                    <View style={st.levelPill}>
                      <Text style={st.levelPillT}>{item.badgeLabel ?? `#${idx + 1} · ${item.finalScore}/10`}</Text>
                    </View>
                  </View>

                  {/* Large Rounded Showcase Card */}
                  <Pressable
                    onPress={() => setActiveEntryId(item.id)}
                    style={({ pressed }) => [
                      st.showcaseBox,
                      { backgroundColor: c.card, borderColor: c.sep },
                      pressed && { transform: [{ scale: 0.985 }] },
                    ]}
                  >
                    <Image source={item.image} style={st.showcaseImg} contentFit="contain" />
                    <View style={st.showcaseOverlay}>
                      <Text numberOfLines={1} style={st.showcaseTitle}>{item.title}</Text>
                      <View style={st.showcaseScorePill}>
                        <Text style={st.showcaseScoreT}>#{idx + 1} · {item.finalScore}/10</Text>
                      </View>
                    </View>
                  </Pressable>

                  {/* Bottom Interactive Pill Reactions: Boost, Like, Fire, Comment, Share */}
                  <View style={st.reactRow}>
                    <Pressable
                      onPress={() => toggleReaction(item.id, "boost")}
                      style={({ pressed }) => [
                        st.reactPill,
                        { backgroundColor: item.boosted ? "rgba(99,102,241,0.16)" : c.fill },
                        pressed && { transform: [{ scale: 0.93 }] },
                      ]}
                    >
                      <Text style={st.reactEmoji}>🚀</Text>
                      <Text style={[st.reactNum, { color: item.boosted ? "#6366F1" : c.label }]}>{item.boosts}</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => toggleLike(item.id)}
                      style={({ pressed }) => [
                        st.reactPill,
                        { backgroundColor: item.liked ? "rgba(247,211,71,0.28)" : c.fill },
                        pressed && { transform: [{ scale: 0.93 }] },
                      ]}
                    >
                      <Text style={st.reactEmoji}>👍</Text>
                      <Text style={[st.reactNum, { color: item.liked ? (dark ? "#F7D347" : "#B45309") : c.label }]}>{item.likes}</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => toggleReaction(item.id, "fire")}
                      style={({ pressed }) => [
                        st.reactPill,
                        { backgroundColor: item.fired ? "rgba(255,82,27,0.16)" : c.fill },
                        pressed && { transform: [{ scale: 0.93 }] },
                      ]}
                    >
                      <Text style={st.reactEmoji}>🔥</Text>
                      <Text style={[st.reactNum, { color: item.fired ? "#FF521B" : c.label }]}>{item.fires}</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setCommentEntryId(item.id)}
                      style={({ pressed }) => [st.reactPill, { backgroundColor: c.fill }, pressed && { transform: [{ scale: 0.93 }] }]}
                    >
                      <Ionicons name="chatbubble-outline" size={13} color={c.label} />
                      <Text style={[st.reactNum, { color: c.label }]}>{item.comments.length}</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => shareProject(item)}
                      style={({ pressed }) => [st.reactPill, { backgroundColor: c.fill, marginLeft: "auto" }, pressed && { transform: [{ scale: 0.93 }] }]}
                    >
                      <Ionicons name="share-outline" size={14} color={c.label} />
                      <Text style={[st.reactNum, { color: c.label }]}>Share</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>

            {/* Compact Live Updates Accordion */}
            <View style={{ gap: 10 }}>
              <Text style={[st.secTitle, { color: c.label }]}>Live Updates</Text>
              <View style={[st.updatesGroup, { backgroundColor: c.card, borderColor: c.sep }]}>
                {LIVE_UPDATES.map((u, idx) => {
                  const open = expandedUpdate === u.id;
                  return (
                    <Pressable
                      key={u.id}
                      onPress={() => setExpandedUpdate(open ? null : u.id)}
                      style={[st.updateItem, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.sep }]}
                    >
                      <View style={st.rowBetween}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 9, flex: 1 }}>
                          <View style={[st.badge, { backgroundColor: u.color }]}>
                            <Text style={st.badgeT}>{u.badge}</Text>
                          </View>
                          <Text style={{ color: c.label, fontSize: 13.5, fontWeight: "700", flex: 1 }} numberOfLines={1}>
                            {u.title}
                          </Text>
                        </View>
                        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={c.label2} />
                      </View>
                      {open && (
                        <Text style={{ color: c.label2, fontSize: 12.5, lineHeight: 19, marginTop: 6 }}>
                          {u.detail}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {/* TAB 2: REGISTER + COLLAPSIBLE CHECKLIST */}
        {subTab === "Register" && (
          <View style={{ gap: 14 }}>
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
              <Text style={[st.secTitle, { color: c.label }]}>Quick Registration</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(["Individual", "Group"] as const).map((tp) => {
                  const active = reg.entryType === tp;
                  return (
                    <Pressable
                      key={tp}
                      onPress={() => saveReg({ ...reg, entryType: tp })}
                      style={[st.typePill, { backgroundColor: active ? "#F7D347" : c.fill }]}
                    >
                      <Text style={{ color: active ? "#141418" : c.label, fontSize: 12.5, fontWeight: "700" }}>
                        {tp}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <TextInput
                placeholder={reg.entryType === "Group" ? "Team / Lead Name *" : "Full Name *"}
                placeholderTextColor={c.label2}
                value={reg.name}
                onChangeText={(name) => saveReg({ ...reg, name })}
                style={[st.input, { color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
              />
              <View style={{ flexDirection: "row", gap: 8, width: "100%" }}>
                <TextInput
                  placeholder="Instagram @handle *"
                  placeholderTextColor={c.label2}
                  value={reg.instagram}
                  onChangeText={(instagram) => saveReg({ ...reg, instagram })}
                  style={[st.input, { flex: 1, minWidth: 0, color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
                />
                <TextInput
                  placeholder="City"
                  placeholderTextColor={c.label2}
                  value={reg.city}
                  onChangeText={(city) => saveReg({ ...reg, city })}
                  style={[st.input, { flex: 1, minWidth: 0, color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
                />
              </View>
              <TextInput
                placeholder="N-Fil3D Order ID / Spool Proof *"
                placeholderTextColor={c.label2}
                value={reg.orderId}
                onChangeText={(orderId) => saveReg({ ...reg, orderId })}
                style={[st.input, { color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
              />
              <TextInput
                placeholder="Filament (e.g. HS PLA+ Rainbow)"
                placeholderTextColor={c.label2}
                value={reg.material}
                onChangeText={(material) => saveReg({ ...reg, material })}
                style={[st.input, { color: c.label, borderColor: c.sep, backgroundColor: c.fill }]}
              />

              <View style={{ position: "relative", alignItems: "center", justifyContent: "center" }}>
                {BURST_PARTICLES.map((p, i) => (
                  <Animated.View
                    key={`sub-${i}`}
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      width: p.size,
                      height: p.round ? p.size : p.size * 0.6,
                      borderRadius: p.round ? p.size / 2 : 2,
                      backgroundColor: p.color,
                      zIndex: 10,
                      opacity: submitBurst.interpolate({ inputRange: [0, 0.15, 0.75, 1], outputRange: [0, 1, 1, 0] }),
                      transform: [
                        { translateX: submitBurst.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx * 1.4] }) },
                        { translateY: submitBurst.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
                        { rotate: submitBurst.interpolate({ inputRange: [0, 1], outputRange: ["0deg", p.rot] }) },
                        { scale: submitBurst.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.25, 0.5] }) },
                      ],
                    }}
                  />
                ))}
                <Animated.View style={{ width: "100%", transform: [{ scale: submitScale }] }}>
                  <Pressable style={st.submitBtn} onPress={handleSubmitRegistration}>
                    <Text style={st.submitBtnT}>
                      {reg.registered ? "Update Entry ✓" : "Submit Registration"}
                    </Text>
                  </Pressable>
                </Animated.View>
              </View>
            </View>

            {/* Collapsible Engagement Checklist */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
              <Pressable style={st.rowBetween} onPress={() => setTasksOpen(!tasksOpen)}>
                <Text style={[st.secTitle, { color: c.label }]}>
                  Engagement Tasks ({completedTasks}/5)
                </Text>
                <Ionicons name={tasksOpen ? "chevron-up" : "chevron-down"} size={18} color={c.label2} />
              </Pressable>

              {tasksOpen &&
                [
                  { key: "follow" as const, label: "Follow @nfil3d on Instagram" },
                  { key: "likeComment" as const, label: "Like & comment on challenge post" },
                  { key: "tag5Friends" as const, label: "Tag 5 friends in comments" },
                  { key: "shareStory" as const, label: "Repost to Instagram Story" },
                  { key: "tagBrands" as const, label: "Post with N-Fil3D spool, tag @nfil3d & #NFil3DPIC2026" },
                ].map((task) => {
                  const done = reg.tasks[task.key];
                  return (
                    <Pressable
                      key={task.key}
                      onPress={() => toggleTask(task.key)}
                      style={[st.taskRow, { borderColor: c.sep }]}
                    >
                      <Ionicons
                        name={done ? "checkbox" : "square-outline"}
                        size={19}
                        color={done ? "#10B981" : c.label2}
                      />
                      <Text style={{ flex: 1, color: done ? c.label : c.label2, fontSize: 13 }}>
                        {task.label}
                      </Text>
                    </Pressable>
                  );
                })}
            </View>
          </View>
        )}

        {/* TAB 3: LEADERBOARD WITH THUMBNAILS (tap for detail modal) */}
        {subTab === "Leaderboard" && (
          <View style={{ gap: 10 }}>
            <Text style={{ color: c.label2, fontSize: 12 }}>
              50% Judges + 50% Audience Likes · Tap any entry for score breakdown
            </Text>
            {rankedEntries.map((item, i) => (
              <Pressable
                key={item.id}
                onPress={() => setActiveEntryId(item.id)}
                style={[st.lbRow, { backgroundColor: c.card, borderColor: c.sep }]}
              >
                <Image source={item.image} style={st.lbThumb} contentFit="cover" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: c.label, fontSize: 13.5, fontWeight: "700" }} numberOfLines={1}>
                    #{i + 1} · {item.title}
                  </Text>
                  <Text style={{ color: c.label2, fontSize: 11.5 }}>
                    {item.handle} · {item.material}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 4 }}>
                  <Text style={{ color: "#FF521B", fontSize: 15, fontWeight: "800" }}>
                    {item.finalScore}
                  </Text>
                  <Pressable
                    onPress={(ev) => {
                      ev.stopPropagation();
                      toggleLike(item.id);
                    }}
                    style={[st.voteBtn, { backgroundColor: item.liked ? "#FF521B" : c.fill }]}
                  >
                    <Ionicons name={item.liked ? "heart" : "heart-outline"} size={12} color={item.liked ? "#FFF" : c.label} />
                    <Text style={{ color: item.liked ? "#FFF" : c.label, fontSize: 11, fontWeight: "700" }}>
                      {item.likes}
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {/* TAB 4: COLLAPSIBLE RULES, JUDGES & TIMELINE */}
        {subTab === "Rules" && (
          <View style={{ gap: 10 }}>
            {/* Accordion 1: Rubric */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
              <Pressable
                style={st.rowBetween}
                onPress={() => setExpandedRule(expandedRule === "rubric" ? null : "rubric")}
              >
                <Text style={[st.secTitle, { color: c.label }]}>50/50 Judging Rubric</Text>
                <Ionicons name={expandedRule === "rubric" ? "chevron-up" : "chevron-down"} size={18} color={c.label2} />
              </Pressable>
              {expandedRule === "rubric" &&
                RUBRIC.map((r) => (
                  <View key={r.label} style={{ gap: 4 }}>
                    <View style={st.rowBetween}>
                      <Text style={{ color: c.label, fontSize: 12.5 }}>{r.label}</Text>
                      <Text style={{ color: c.label2, fontSize: 12, fontWeight: "700" }}>{r.pct}%</Text>
                    </View>
                    <View style={[st.progTrack, { backgroundColor: c.fill }]}>
                      <View style={[st.progFill, { width: `${r.pct}%`, backgroundColor: r.color }]} />
                    </View>
                  </View>
                ))}
            </View>

            {/* Accordion 2: Judges */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
              <Pressable
                style={st.rowBetween}
                onPress={() => setExpandedRule(expandedRule === "judges" ? null : "judges")}
              >
                <Text style={[st.secTitle, { color: c.label }]}>Expert Judging Panel (5)</Text>
                <Ionicons name={expandedRule === "judges" ? "chevron-up" : "chevron-down"} size={18} color={c.label2} />
              </Pressable>
              {expandedRule === "judges" &&
                JUDGES.map((j) => (
                  <View key={j.name} style={[st.judgeRow, { borderColor: c.sep }]}>
                    <View style={st.judgeAvatar}>
                      <Ionicons name="person" size={14} color="#141418" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.label, fontSize: 13, fontWeight: "700" }}>{j.name}</Text>
                      <Text style={{ color: c.label2, fontSize: 11.5 }}>{j.role}</Text>
                    </View>
                  </View>
                ))}
            </View>

            {/* Accordion 3: Timeline */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.sep }]}>
              <Pressable
                style={st.rowBetween}
                onPress={() => setExpandedRule(expandedRule === "timeline" ? null : "timeline")}
              >
                <Text style={[st.secTitle, { color: c.label }]}>Challenge Timeline</Text>
                <Ionicons name={expandedRule === "timeline" ? "chevron-up" : "chevron-down"} size={18} color={c.label2} />
              </Pressable>
              {expandedRule === "timeline" &&
                TIMELINE.map((t) => (
                  <View key={t.date} style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                    <View style={st.timeBadge}>
                      <Text style={st.timeBadgeT}>{t.date}</Text>
                    </View>
                    <Text style={{ flex: 1, color: c.label, fontSize: 12.5 }}>{t.title}</Text>
                  </View>
                ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Floating Celebration Toast */}
      {showToast && (
        <Animated.View
          pointerEvents="none"
          style={[
            st.toastPill,
            {
              top: insets.top + HEADER_H + 8,
              opacity: toastAnim,
              transform: [
                { translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] }) },
                { scale: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
              ],
            },
          ]}
        >
          <Ionicons name="sparkles" size={15} color="#141418" />
          <Text style={st.toastText}>{toastMsg}</Text>
        </Animated.View>
      )}

      {/* Entry Detail Modal (opens when tapping any photo card or leaderboard row) */}
      <Modal
        visible={!!activeEntry}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveEntryId(null)}
      >
        <View style={st.modalBackdrop}>
          {activeEntry && (
            <View style={[st.modalCard, { backgroundColor: c.card }]}>
              <Image source={activeEntry.image} style={st.modalImg} contentFit="contain" />
              <Pressable style={st.modalClose} onPress={() => setActiveEntryId(null)}>
                <Ionicons name="close" size={20} color="#FFF" />
              </Pressable>

              <View style={{ padding: 16, gap: 10 }}>
                <View style={st.rowBetween}>
                  <Text style={{ color: c.label, fontSize: 18, fontWeight: "800", flex: 1 }}>
                    {activeEntry.title}
                  </Text>
                  <View style={st.scoreBadge}>
                    <Text style={st.scoreBadgeT}>{activeEntry.finalScore}/10</Text>
                  </View>
                </View>

                <Text style={{ color: c.label2, fontSize: 13 }}>
                  {activeEntry.creator} ({activeEntry.handle}) · {activeEntry.city}
                </Text>
                <Text style={{ color: c.label2, fontSize: 12.5 }}>
                  Filament: <Text style={{ color: c.label, fontWeight: "700" }}>{activeEntry.material}</Text>
                </Text>

                <View style={[st.formulaBox, { backgroundColor: c.fill }]}>
                  <Text style={{ color: c.label, fontSize: 12.5, fontWeight: "700" }}>
                    50% Judges ({activeEntry.judgesPts} pts) + 50% Audience ({activeEntry.likesPts} pts)
                  </Text>
                </View>

                <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
                  <Pressable
                    onPress={() => toggleLike(activeEntry.id)}
                    style={[
                      st.modalBtn,
                      { flex: 1, backgroundColor: activeEntry.liked ? "#FF521B" : c.label },
                    ]}
                  >
                    <Ionicons
                      name={activeEntry.liked ? "heart" : "heart-outline"}
                      size={16}
                      color={activeEntry.liked ? "#FFF" : c.bg}
                    />
                    <Text style={{ color: activeEntry.liked ? "#FFF" : c.bg, fontWeight: "800", fontSize: 13.5 }}>
                      {activeEntry.liked ? `Voted (${activeEntry.likes})` : `Vote ♥ (${activeEntry.likes})`}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => Linking.openURL("https://www.instagram.com/nfil3d/")}
                    style={[st.modalBtn, { backgroundColor: "#D6409F", paddingHorizontal: 16 }]}
                  >
                    <Ionicons name="logo-instagram" size={16} color="#FFF" />
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </View>
      </Modal>
      {/* Comments Modal */}
      <Modal
        visible={!!commentEntry}
        transparent
        animationType="slide"
        onRequestClose={() => setCommentEntryId(null)}
      >
        <View style={st.modalBackdrop}>
          {commentEntry && (
            <View style={[st.modalCard, { backgroundColor: c.card, padding: 18, gap: 12 }]}>
              <View style={st.rowBetween}>
                <Text style={{ color: c.label, fontSize: 16.5, fontWeight: "800" }}>
                  Comments · {commentEntry.title}
                </Text>
                <Pressable onPress={() => setCommentEntryId(null)} hitSlop={8}>
                  <Ionicons name="close" size={20} color={c.label2} />
                </Pressable>
              </View>
              <ScrollView style={{ maxHeight: 220 }} contentContainerStyle={{ gap: 10 }}>
                {commentEntry.comments.length === 0 ? (
                  <Text style={{ color: c.label2, fontSize: 13, paddingVertical: 14, textAlign: "center" }}>
                    No comments yet — be the first maker to comment!
                  </Text>
                ) : (
                  commentEntry.comments.map((cm) => (
                    <View key={cm.id} style={[st.cmRow, { backgroundColor: c.fill }]}>
                      <View style={st.rowBetween}>
                        <Text style={{ color: c.label, fontSize: 12, fontWeight: "800" }}>{cm.user}</Text>
                        <Text style={{ color: c.label2, fontSize: 10.5 }}>{cm.time}</Text>
                      </View>
                      <Text style={{ color: c.label, fontSize: 12.5, lineHeight: 17 }}>{cm.text}</Text>
                    </View>
                  ))
                )}
              </ScrollView>
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <TextInput
                  value={commentDraft}
                  onChangeText={setCommentDraft}
                  placeholder="Write a comment..."
                  placeholderTextColor={c.label2}
                  style={[st.cmInput, { color: c.label, backgroundColor: c.fill }]}
                />
                <Pressable onPress={submitComment} style={st.cmSend}>
                  <Ionicons name="send" size={16} color="#141418" />
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Post Project Modal */}
      <Modal
        visible={postModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPostModalOpen(false)}
      >
        <View style={st.modalBackdrop}>
          <View style={[st.modalCard, { backgroundColor: c.card, padding: 18, gap: 12 }]}>
            <View style={st.rowBetween}>
              <Text style={{ color: c.label, fontSize: 17.5, fontWeight: "800" }}>Share Your 3D Print</Text>
              <Pressable onPress={() => setPostModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={20} color={c.label2} />
              </Pressable>
            </View>
            <TextInput
              value={postTitle}
              onChangeText={setPostTitle}
              placeholder="Project title (e.g. Articulated Dragon)"
              placeholderTextColor={c.label2}
              style={[st.cmInput, { color: c.label, backgroundColor: c.fill, flex: 0, width: "100%" }]}
            />
            <TextInput
              value={postMaterial}
              onChangeText={setPostMaterial}
              placeholder="NFIL3D Filament used"
              placeholderTextColor={c.label2}
              style={[st.cmInput, { color: c.label, backgroundColor: c.fill, flex: 0, width: "100%" }]}
            />
            <Pressable onPress={pickProjectPhoto} style={[st.cmRow, { backgroundColor: c.fill, flexDirection: "row", alignItems: "center", gap: 8 }]}>
              <Ionicons name="image-outline" size={18} color="#3B82F6" />
              <Text style={{ color: c.label, fontSize: 13, fontWeight: "600" }}>
                {postPhoto ? "Print photo attached ✓" : "Attach 3D print photo"}
              </Text>
            </Pressable>
            <Pressable onPress={submitProject} style={st.postSubmitBtn}>
              <Text style={{ color: "#141418", fontSize: 14.5, fontWeight: "800" }}>Publish to Community</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  storyItem: { alignItems: "center", gap: 5, width: 64 },
  liveMakersRing: {
    height: 54,
    paddingHorizontal: 8,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: "#8B5CF6",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(99,102,241,0.08)",
  },
  liveAvatarStack: { flexDirection: "row", alignItems: "center" },
  stackAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: "#FFF", alignItems: "center", justifyContent: "center" },
  stackAvT: { color: "#FFF", fontSize: 12, fontWeight: "800" },
  storyRing: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: "#8B5CF6", padding: 2, overflow: "hidden" },
  storyAvImg: { width: "100%", height: "100%", borderRadius: 24 },
  storyLbl: { fontSize: 11, fontWeight: "600" },
  postProjBtn: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#FF521B", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  postProjBtnT: { color: "#FFF", fontSize: 11.5, fontWeight: "800" },
  socialCard: { gap: 10 },
  authorAv: { width: 32, height: 32, borderRadius: 16, overflow: "hidden" },
  levelPill: { backgroundColor: "rgba(245,158,11,0.16)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  levelPillT: { color: "#D97706", fontSize: 11, fontWeight: "700" },
  showcaseBox: { height: 236, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden", position: "relative" },
  showcaseImg: { width: "100%", height: "100%" },
  showcaseOverlay: { position: "absolute", left: 12, right: 12, bottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  showcaseTitle: { flex: 1, color: "#FFF", fontSize: 14, fontWeight: "800", backgroundColor: "rgba(18,18,22,0.78)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, overflow: "hidden" },
  showcaseScorePill: { backgroundColor: "rgba(18,18,22,0.85)", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  showcaseScoreT: { color: "#F7D347", fontSize: 11, fontWeight: "800" },
  reactRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  reactPill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  reactEmoji: { fontSize: 12.5 },
  reactNum: { fontSize: 12, fontWeight: "700", fontVariant: ["tabular-nums"] },
  cmRow: { borderRadius: 12, padding: 10, gap: 3 },
  cmInput: { flex: 1, height: 42, borderRadius: 12, paddingHorizontal: 12, fontSize: 13.5 },
  cmSend: { width: 42, height: 42, borderRadius: 12, backgroundColor: "#F7D347", alignItems: "center", justifyContent: "center" },
  postSubmitBtn: { height: 46, borderRadius: 999, backgroundColor: "#F7D347", alignItems: "center", justifyContent: "center" },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 },
  pageTitle: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  interestBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  heroCard: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#000000",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    marginBottom: 14,
    minHeight: 196,
  },
  heroContent: { padding: 15, gap: 10 },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,82,27,0.9)",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFF" },
  livePillT: { color: "#FFF", fontSize: 10, fontWeight: "800" },
  hashT: { color: "#F7D347", fontSize: 11.5, fontWeight: "800" },
  heroTitle: { color: "#FFF", fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  prizeRow: { flexDirection: "row", gap: 8 },
  prizeChip: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: "center",
  },
  prizeVal: { color: "#F7D347", fontSize: 13.5, fontWeight: "800" },
  prizeLbl: { color: "rgba(255,255,255,0.8)", fontSize: 10 },
  heroActions: { flexDirection: "row", gap: 8, marginTop: 2 },
  heroPrimaryBtn: {
    flex: 1,
    backgroundColor: "#F7D347",
    borderRadius: 999,
    paddingVertical: 9,
    alignItems: "center",
  },
  heroPrimaryT: { color: "#141418", fontSize: 13, fontWeight: "800" },
  heroSecBtn: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  heroSecT: { color: "#FFF", fontSize: 12.5, fontWeight: "700" },
  heroBannerSub: { color: "rgba(255,255,255,0.85)", fontSize: 12.5, lineHeight: 18 },
  dotRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, marginTop: 8 },
  dot: { height: 6, borderRadius: 3 },
  segTrack: { flexDirection: "row", padding: 5, borderRadius: 16, gap: 4, marginBottom: 18, overflow: "visible" },
  segPill: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 9, borderRadius: 11 },
  updatesGroup: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  updateItem: { paddingHorizontal: 14, paddingVertical: 13, gap: 4 },
  subTabRow: { gap: 8, paddingBottom: 14, paddingRight: 8 },
  subTabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexShrink: 0,
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
    overflow: "hidden",
  },
  secTitle: { fontSize: 14.5, fontWeight: "800" },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  updateRow: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 11,
    gap: 4,
  },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  badgeT: { color: "#FFF", fontSize: 9.5, fontWeight: "800" },
  wkPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  gridCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  imgBox: { height: 126, backgroundColor: "#FFFFFF", padding: 6 },
  cardImg: { width: "100%", height: "100%" },
  rankTag: {
    position: "absolute",
    top: 7,
    left: 7,
    backgroundColor: "rgba(20,20,24,0.82)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rankTagT: { color: "#F7D347", fontSize: 10, fontWeight: "800" },
  lbRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
  },
  lbThumb: { width: 52, height: 52, borderRadius: 10 },
  voteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typePill: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 10 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  submitBtn: {
    backgroundColor: "#FF521B",
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  submitBtnT: { color: "#FFF", fontSize: 14, fontWeight: "800" },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  progTrack: { height: 6, borderRadius: 999, overflow: "hidden" },
  progFill: { height: 6, borderRadius: 999 },
  judgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  judgeAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#F7D347",
    alignItems: "center",
    justifyContent: "center",
  },
  timeBadge: {
    backgroundColor: "#FF521B",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 96,
    alignItems: "center",
  },
  timeBadgeT: { color: "#FFF", fontSize: 10.5, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
    padding: 12,
  },
  modalCard: { borderRadius: 20, overflow: "hidden", width: "100%", maxWidth: 520, alignSelf: "center" },
  modalImg: { width: "100%", height: 220, backgroundColor: "#FFFFFF" },
  modalClose: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreBadge: {
    backgroundColor: "#F7D347",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  scoreBadgeT: { color: "#141418", fontSize: 13, fontWeight: "800" },
  formulaBox: { padding: 10, borderRadius: 10 },
  modalBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 999,
    paddingVertical: 12,
  },
  interestWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  interestRing: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#10B981",
  },
  toastPill: {
    position: "absolute",
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#F7D347",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    zIndex: 50,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  toastText: { color: "#141418", fontSize: 12.5, fontWeight: "800" },
});
