// Community: N-Fil3D Print India Challenge 2026 (#NFil3DPIC2026) — Registration, Live Updates, Weekly Top 10, 50/50 Leaderboard & Rules.
import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
  Alert,
  Linking,
  Share,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../lib/theme";
import Header, { HEADER_H } from "../../components/Header";

type SubTab = "Live Feed" | "Register" | "Leaderboard" | "Rules & Judges";

type EntryItem = {
  id: string;
  title: string;
  creator: string;
  handle: string;
  city: string;
  material: string;
  week: 1 | 2 | 3 | 4;
  judgesRank: number; // 1..10 (10..1 pts)
  likes: number;
  liked?: boolean;
  isWeeklyTop10?: boolean;
  tag: string;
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
  registeredAt?: string;
};

const STORAGE_REG = "nfil3d_pic2026_reg_v1";
const STORAGE_ENTRIES = "nfil3d_pic2026_entries_v1";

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
    title: "Articulated Bharatanatyam Automaton",
    creator: "Aarav Mehta",
    handle: "@aarav.prints",
    city: "Mumbai",
    material: "Silk PLA+ Gold",
    week: 2,
    judgesRank: 1,
    likes: 418,
    isWeeklyTop10: true,
    tag: "Week 2 #1",
  },
  {
    id: "e2",
    title: "Modular ISRO Launchpad Diorama",
    creator: "Team SkyForge (4)",
    handle: "@skyforge_3d",
    city: "Bengaluru",
    material: "Matte PLA+ White & Orange",
    week: 2,
    judgesRank: 2,
    likes: 389,
    isWeeklyTop10: true,
    tag: "Week 2 Top 10",
  },
  {
    id: "e3",
    title: "Kinetic Lotus Desk Lamp",
    creator: "Riya Verma",
    handle: "@riya.makes",
    city: "Pune",
    material: "Translucent PETG",
    week: 1,
    judgesRank: 3,
    likes: 342,
    isWeeklyTop10: true,
    tag: "Week 1 Winner",
  },
  {
    id: "e4",
    title: "Monocoque RC Drone Frame",
    creator: "Kabir Singh",
    handle: "@kabir_fpv",
    city: "Delhi",
    material: "Carbon Fiber PETG",
    week: 1,
    judgesRank: 4,
    likes: 295,
    isWeeklyTop10: true,
    tag: "Week 1 Top 10",
  },
  {
    id: "e5",
    title: "Flexible Parametric Running Sole",
    creator: "Neha Kulkarni",
    handle: "@neha.cad",
    city: "Hyderabad",
    material: "TPU 95A",
    week: 2,
    judgesRank: 5,
    likes: 251,
    isWeeklyTop10: true,
    tag: "Week 2 Top 10",
  },
];

const LIVE_UPDATES = [
  {
    id: "u1",
    time: "Just now",
    badge: "WEEK 2 TOP 10",
    badgeBg: "#FF521B",
    text: "Panel shortlisted 10 finalists for Week 2! Audience voting (50% weight) is live.",
  },
  {
    id: "u2",
    time: "18m ago",
    badge: "ENGAGEMENT",
    badgeBg: "#D6409F",
    text: "5 daily story-share rewards (₹1,000 each) + ₹5,100 Top Engagement prize active on Instagram.",
  },
  {
    id: "u3",
    time: "1h ago",
    badge: "NEW ENTRY",
    badgeBg: "#1F9D55",
    text: "@skyforge_3d (Bengaluru) submitted 'Modular ISRO Launchpad Diorama' with N-Fil3D spool proof.",
  },
  {
    id: "u4",
    time: "3h ago",
    badge: "ANNOUNCEMENT",
    badgeBg: "#3B82F6",
    text: "342+ makers registered across India toward the 1,000-entry goal for July 1–31.",
  },
];

const JUDGES = [
  { name: "Karan Sethi", role: "Lead Design & Maker Judge" },
  { name: "Shraddha Mamidala", role: "Creative & Product Jury" },
  { name: "Prof. of Design", role: "Industrial & Academic Panel" },
  { name: "Architect (Ar.)", role: "Form, Structure & Aesthetics" },
  { name: "Automotive Designer", role: "Surface & Engineering Detail" },
];

const RUBRIC = [
  { label: "Creativity & Design", pct: 30, color: "#FF521B" },
  { label: "Print Quality & Finish", pct: 30, color: "#10B981" },
  { label: "Technical Difficulty", pct: 20, color: "#3B82F6" },
  { label: "Presentation & Story", pct: 20, color: "#D6409F" },
];

const TIMELINE = [
  { date: "May 1 – 15", title: "Bulk Announcement & Infra Setup" },
  { date: "May 15 – Jun 30", title: "Ads, Colleges & Makerspaces Outreach" },
  { date: "Jul 1 – Jul 31", title: "1-Month Competition + Weekly Top 10" },
  { date: "Aug 15", title: "Grand Winner & 7 Prize Winners Announced" },
  { date: "Aug 30", title: "₹1,10,100 Prize Pool Payouts Completed" },
];

export default function CommunityTab() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [subTab, setSubTab] = useState<SubTab>("Live Feed");
  const [selectedWeek, setSelectedWeek] = useState<0 | 1 | 2>(0); // 0 = All weeks
  const [entries, setEntries] = useState<EntryItem[]>(INITIAL_ENTRIES);
  const [reg, setReg] = useState<RegistrationData>(DEFAULT_REG);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_REG)
      .then((raw) => {
        if (raw) setReg({ ...DEFAULT_REG, ...JSON.parse(raw) });
      })
      .catch(() => {});
    AsyncStorage.getItem(STORAGE_ENTRIES)
      .then((raw) => {
        if (raw) setEntries(JSON.parse(raw));
      })
      .catch(() => {});
  }, []);

  const saveReg = (next: RegistrationData) => {
    setReg(next);
    AsyncStorage.setItem(STORAGE_REG, JSON.stringify(next)).catch(() => {});
  };

  const toggleInterested = () => {
    const next = { ...reg, interested: !reg.interested };
    saveReg(next);
  };

  const toggleTask = (key: keyof RegistrationData["tasks"]) => {
    saveReg({
      ...reg,
      tasks: { ...reg.tasks, [key]: !reg.tasks[key] },
    });
  };

  const completedTasks = Object.values(reg.tasks).filter(Boolean).length;

  const toggleLikeEntry = (id: string) => {
    const next = entries.map((e) =>
      e.id === id
        ? { ...e, liked: !e.liked, likes: e.liked ? Math.max(0, e.likes - 1) : e.likes + 1 }
        : e
    );
    setEntries(next);
    AsyncStorage.setItem(STORAGE_ENTRIES, JSON.stringify(next)).catch(() => {});
  };

  // Compute 50% Judges + 50% Audience Likes 10-point score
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

  const handleSubmitRegistration = () => {
    if (!reg.name.trim() || !reg.instagram.trim() || !reg.orderId.trim()) {
      Alert.alert(
        "Details Required",
        "Please enter your Name / Team Lead, Instagram handle, and N-Fil3D Order ID or Spool Invoice proof."
      );
      return;
    }
    const handle = reg.instagram.startsWith("@") ? reg.instagram.trim() : `@${reg.instagram.trim()}`;
    const updated: RegistrationData = {
      ...reg,
      instagram: handle,
      registered: true,
      interested: true,
      registeredAt: new Date().toLocaleDateString(),
    };
    saveReg(updated);

    // Add user's entry to live leaderboard if not already added
    const userEntryId = "user-pic-entry";
    if (!entries.some((e) => e.id === userEntryId)) {
      const newEntry: EntryItem = {
        id: userEntryId,
        title: `${reg.material} Challenge Entry`,
        creator: reg.entryType === "Group" ? `${reg.name.trim()} (${reg.groupSize})` : reg.name.trim(),
        handle,
        city: reg.city.trim() || "India",
        material: reg.material.trim() || "HS PLA+",
        week: 2,
        judgesRank: 6,
        likes: 1,
        liked: true,
        isWeeklyTop10: true,
        tag: "Registered",
      };
      const nextEntries = [newEntry, ...entries];
      setEntries(nextEntries);
      AsyncStorage.setItem(STORAGE_ENTRIES, JSON.stringify(nextEntries)).catch(() => {});
    }

    Alert.alert(
      "Registered for #NFil3DPIC2026!",
      "Your registration & N-Fil3D spool proof are saved. Complete all 5 Instagram engagement tasks to maximize your 50% Audience Score!"
    );
    setSubTab("Live Feed");
  };

  const shareChallenge = async () => {
    try {
      await Share.share({
        message:
          "Join the N-Fil3D Print India Challenge 2026 (#NFil3DPIC2026)! ₹1,10,100 prize pool (₹1,00,000 Grand Prize). Print with N-Fil3D filament, tag @nfil3d & @anthropicai, and register on nfil3d.com!",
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
          paddingHorizontal: 16,
        }}
      >
        {/* Page Heading */}
        <View style={st.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={[st.pageTitle, { color: c.label }]}>Community &amp; Challenge</Text>
            <Text style={{ color: c.label2, fontSize: 12.5 }}>
              #NFil3DPIC2026 · Live updates, weekly winners &amp; voting
            </Text>
          </View>
          <Pressable
            onPress={toggleInterested}
            style={[
              st.interestBtn,
              {
                backgroundColor: reg.interested ? "#10B981" : c.card,
                borderColor: reg.interested ? "#10B981" : c.border,
              },
            ]}
          >
            <Ionicons
              name={reg.interested ? "checkmark-circle" : "star-outline"}
              size={15}
              color={reg.interested ? "#FFF" : c.label}
            />
            <Text style={{ color: reg.interested ? "#FFF" : c.label, fontSize: 12, fontWeight: "700" }}>
              {reg.interested ? "Interested ✓" : "Add Interested"}
            </Text>
          </Pressable>
        </View>

        {/* Hero PIC 2026 Banner */}
        <View style={st.heroCard}>
          <View style={st.heroTop}>
            <View style={st.livePill}>
              <View style={st.liveDot} />
              <Text style={st.livePillT}>1–31 JULY · 1-MONTH CHALLENGE</Text>
            </View>
            <Text style={st.hashT}>#NFil3DPIC2026</Text>
          </View>

          <Text style={st.heroTitle}>N-Fil3D Print India Challenge</Text>
          <Text style={st.heroSub}>
            India-wide Instagram &amp; maker challenge. 50% Expert Panel + 50% Audience Vote · Target 1,000+ entries.
          </Text>

          <View style={st.prizeRow}>
            <View style={st.prizeBox}>
              <Text style={st.prizeVal}>₹1,00,000</Text>
              <Text style={st.prizeLbl}>1 Grand Winner</Text>
            </View>
            <View style={st.prizeBox}>
              <Text style={st.prizeVal}>₹5,100</Text>
              <Text style={st.prizeLbl}>Top Engagement</Text>
            </View>
            <View style={st.prizeBox}>
              <Text style={st.prizeVal}>5 × ₹1,000</Text>
              <Text style={st.prizeLbl}>Share &amp; Story</Text>
            </View>
          </View>

          <View style={st.heroActions}>
            <Pressable style={st.heroPrimaryBtn} onPress={() => setSubTab("Register")}>
              <Text style={st.heroPrimaryT}>
                {reg.registered ? "My Entry Pass ✓" : "Register Now"}
              </Text>
            </Pressable>
            <Pressable style={st.heroSecBtn} onPress={shareChallenge}>
              <Ionicons name="share-social-outline" size={15} color="#FFF" />
              <Text style={st.heroSecT}>Share</Text>
            </Pressable>
            <Pressable
              style={st.heroSecBtn}
              onPress={() => Linking.openURL("https://www.instagram.com/nfil3d/")}
            >
              <Ionicons name="logo-instagram" size={15} color="#FFF" />
              <Text style={st.heroSecT}>@nfil3d</Text>
            </Pressable>
          </View>
        </View>

        {/* Sub-tab Switcher */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.subTabRow}>
          {(["Live Feed", "Register", "Leaderboard", "Rules & Judges"] as SubTab[]).map((t) => {
            const active = subTab === t;
            return (
              <Pressable
                key={t}
                onPress={() => setSubTab(t)}
                style={[
                  st.subTabPill,
                  {
                    backgroundColor: active ? c.ink : c.card,
                    borderColor: active ? c.ink : c.border,
                  },
                ]}
              >
                <Text style={{ color: active ? c.onInk : c.label2, fontSize: 12.5, fontWeight: "700" }}>
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* TAB 1: LIVE FEED & WEEKLY WINNERS */}
        {subTab === "Live Feed" && (
          <View style={{ gap: 16 }}>
            {/* Engagement Checklist Quick Progress */}
            <Pressable
              onPress={() => setSubTab("Register")}
              style={[st.card, { backgroundColor: c.card, borderColor: c.border }]}
            >
              <View style={st.rowBetween}>
                <Text style={[st.secTitle, { color: c.label }]}>
                  Your Challenge Checklist ({completedTasks}/5)
                </Text>
                <Text style={{ color: "#FF521B", fontSize: 12, fontWeight: "700" }}>
                  {reg.registered ? "Registered ✓" : "Complete →"}
                </Text>
              </View>
              <View style={[st.progTrack, { backgroundColor: c.surface2 }]}>
                <View style={[st.progFill, { width: `${(completedTasks / 5) * 100}%` }]} />
              </View>
              <Text style={{ color: c.label2, fontSize: 12 }}>
                Follow @nfil3d · Like &amp; comment · Tag 5 friends · Repost to story · Tag @nfil3d &amp; @anthropicai
              </Text>
            </Pressable>

            {/* Live Updates Ticker */}
            <View style={{ gap: 10 }}>
              <Text style={[st.secTitle, { color: c.label }]}>Live Competition Updates</Text>
              {LIVE_UPDATES.map((u) => (
                <View key={u.id} style={[st.updateRow, { backgroundColor: c.card, borderColor: c.border }]}>
                  <View style={st.rowBetween}>
                    <View style={[st.badge, { backgroundColor: u.badgeBg }]}>
                      <Text style={st.badgeT}>{u.badge}</Text>
                    </View>
                    <Text style={{ color: c.label3, fontSize: 11 }}>{u.time}</Text>
                  </View>
                  <Text style={{ color: c.label, fontSize: 13, lineHeight: 18 }}>{u.text}</Text>
                </View>
              ))}
            </View>

            {/* Weekly Winners Announcement */}
            <View style={{ gap: 10 }}>
              <View style={st.rowBetween}>
                <Text style={[st.secTitle, { color: c.label }]}>Weekly Top 10 &amp; Winners</Text>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {([0, 1, 2] as const).map((w) => (
                    <Pressable
                      key={w}
                      onPress={() => setSelectedWeek(w)}
                      style={[
                        st.wkPill,
                        {
                          backgroundColor: selectedWeek === w ? "#F7D347" : c.surface2,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: selectedWeek === w ? "#141418" : c.label2,
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        {w === 0 ? "All" : `Wk ${w}`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {weeklyFiltered.map((item, idx) => (
                <View key={item.id} style={[st.entryCard, { backgroundColor: c.card, borderColor: c.border }]}>
                  <View style={st.rowBetween}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
                      <View style={st.rankCircle}>
                        <Text style={st.rankCircleT}>#{idx + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.label, fontSize: 14, fontWeight: "700" }} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={{ color: c.label2, fontSize: 12 }}>
                          {item.creator} · {item.handle} · {item.city}
                        </Text>
                      </View>
                    </View>
                    <View style={[st.scorePill, { backgroundColor: c.surface2 }]}>
                      <Text style={{ color: c.label, fontSize: 12, fontWeight: "800" }}>
                        {item.finalScore}/10
                      </Text>
                    </View>
                  </View>

                  <View style={st.rowBetween}>
                    <Text style={{ color: c.label3, fontSize: 11.5 }}>
                      Filament: {item.material} · Judges {item.judgesPts} · Audience {item.likesPts}
                    </Text>
                    <Pressable
                      onPress={() => toggleLikeEntry(item.id)}
                      style={[
                        st.voteBtn,
                        {
                          backgroundColor: item.liked ? "#FF521B" : c.surface2,
                        },
                      ]}
                    >
                      <Ionicons name={item.liked ? "heart" : "heart-outline"} size={14} color={item.liked ? "#FFF" : c.label} />
                      <Text style={{ color: item.liked ? "#FFF" : c.label, fontSize: 12, fontWeight: "700" }}>
                        {item.likes}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* TAB 2: USER REGISTRATION & ENGAGEMENT TASKS */}
        {subTab === "Register" && (
          <View style={{ gap: 14 }}>
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <Text style={[st.secTitle, { color: c.label }]}>
                Participant Registration (nfil3d.com)
              </Text>
              <Text style={{ color: c.label2, fontSize: 12 }}>
                Enter alone or as a group. Proof of N-Fil3D filament (Order ID + spool visible in Instagram post) is required.
              </Text>

              {/* Individual vs Group */}
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(["Individual", "Group"] as const).map((tp) => {
                  const active = reg.entryType === tp;
                  return (
                    <Pressable
                      key={tp}
                      onPress={() => saveReg({ ...reg, entryType: tp })}
                      style={[
                        st.typePill,
                        {
                          backgroundColor: active ? c.ink : c.surface2,
                        },
                      ]}
                    >
                      <Text style={{ color: active ? c.onInk : c.label, fontSize: 12.5, fontWeight: "700" }}>
                        {tp}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <TextInput
                placeholder={reg.entryType === "Group" ? "Team / Lead Name *" : "Your Full Name *"}
                placeholderTextColor={c.label3}
                value={reg.name}
                onChangeText={(name) => saveReg({ ...reg, name })}
                style={[st.input, { color: c.label, borderColor: c.border, backgroundColor: c.surface2 }]}
              />

              {reg.entryType === "Group" && (
                <TextInput
                  placeholder="Team Size (max 5 members)"
                  placeholderTextColor={c.label3}
                  value={reg.groupSize}
                  onChangeText={(groupSize) => saveReg({ ...reg, groupSize })}
                  keyboardType="number-pad"
                  style={[st.input, { color: c.label, borderColor: c.border, backgroundColor: c.surface2 }]}
                />
              )}

              <View style={{ flexDirection: "row", gap: 8 }}>
                <TextInput
                  placeholder="Instagram @handle *"
                  placeholderTextColor={c.label3}
                  value={reg.instagram}
                  onChangeText={(instagram) => saveReg({ ...reg, instagram })}
                  style={[st.input, { flex: 1, color: c.label, borderColor: c.border, backgroundColor: c.surface2 }]}
                />
                <TextInput
                  placeholder="City"
                  placeholderTextColor={c.label3}
                  value={reg.city}
                  onChangeText={(city) => saveReg({ ...reg, city })}
                  style={[st.input, { flex: 1, color: c.label, borderColor: c.border, backgroundColor: c.surface2 }]}
                />
              </View>

              <TextInput
                placeholder="N-Fil3D Order ID / Spool Invoice Proof *"
                placeholderTextColor={c.label3}
                value={reg.orderId}
                onChangeText={(orderId) => saveReg({ ...reg, orderId })}
                style={[st.input, { color: c.label, borderColor: c.border, backgroundColor: c.surface2 }]}
              />

              <TextInput
                placeholder="N-Fil3D Filament Used (e.g. HS PLA+ Rainbow)"
                placeholderTextColor={c.label3}
                value={reg.material}
                onChangeText={(material) => saveReg({ ...reg, material })}
                style={[st.input, { color: c.label, borderColor: c.border, backgroundColor: c.surface2 }]}
              />

              <TextInput
                placeholder="Instagram Reel / Carousel Link (optional now)"
                placeholderTextColor={c.label3}
                value={reg.reelUrl}
                onChangeText={(reelUrl) => saveReg({ ...reg, reelUrl })}
                style={[st.input, { color: c.label, borderColor: c.border, backgroundColor: c.surface2 }]}
              />

              <Pressable style={st.submitBtn} onPress={handleSubmitRegistration}>
                <Text style={st.submitBtnT}>
                  {reg.registered ? "Update Registration ✓" : "Submit Challenge Registration"}
                </Text>
              </Pressable>
            </View>

            {/* Engagement Tasks Checklist */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <Text style={[st.secTitle, { color: c.label }]}>
                Instagram &amp; Engagement Tasks ({completedTasks}/5)
              </Text>
              <Text style={{ color: c.label2, fontSize: 12 }}>
                Counts toward the 50% Audience Vote + ₹5,100 Top Engagement &amp; 5 × ₹1,000 rewards.
              </Text>

              {[
                { key: "follow" as const, label: "Follow @nfil3d on Instagram" },
                { key: "likeComment" as const, label: "Like & comment on the official challenge post" },
                { key: "tag5Friends" as const, label: "Tag 5 friends in the comments" },
                { key: "shareStory" as const, label: "Share / repost challenge to your Instagram Story" },
                { key: "tagBrands" as const, label: "Tag @nfil3d, #NFil3DPIC2026 & @anthropicai with spool visible" },
              ].map((task) => {
                const done = reg.tasks[task.key];
                return (
                  <Pressable
                    key={task.key}
                    onPress={() => toggleTask(task.key)}
                    style={[st.taskRow, { borderColor: c.border }]}
                  >
                    <Ionicons
                      name={done ? "checkbox" : "square-outline"}
                      size={20}
                      color={done ? "#10B981" : c.label2}
                    />
                    <Text
                      style={{
                        flex: 1,
                        color: done ? c.label : c.label2,
                        fontSize: 13,
                        fontWeight: done ? "700" : "500",
                      }}
                    >
                      {task.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* TAB 3: 50/50 LEADERBOARD */}
        {subTab === "Leaderboard" && (
          <View style={{ gap: 12 }}>
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <Text style={[st.secTitle, { color: c.label }]}>50% Judges + 50% Audience Formula</Text>
              <Text style={{ color: c.label2, fontSize: 12.5, lineHeight: 18 }}>
                Final Score = 0.5 × Judges' Rank Points + 0.5 × Audience Likes Points (Rank 1 = 10 pts … Rank 10 = 1 pt). Tap ♥ to vote!
              </Text>
            </View>

            {rankedEntries.map((item, i) => (
              <View key={item.id} style={[st.entryCard, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={st.rowBetween}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                    <View
                      style={[
                        st.rankCircle,
                        { backgroundColor: i === 0 ? "#F7D347" : i === 1 ? "#E5E7EB" : "#FF521B" },
                      ]}
                    >
                      <Text style={[st.rankCircleT, { color: i < 2 ? "#141418" : "#FFF" }]}>
                        #{i + 1}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: c.label, fontSize: 14, fontWeight: "700" }}>{item.title}</Text>
                      <Text style={{ color: c.label2, fontSize: 12 }}>
                        {item.creator} ({item.handle}) · {item.material}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: "#FF521B", fontSize: 16, fontWeight: "800" }}>
                    {item.finalScore}
                  </Text>
                </View>

                <View style={st.rowBetween}>
                  <Text style={{ color: c.label3, fontSize: 11.5 }}>
                    Judges Rank #{item.judgesRank} ({item.judgesPts} pts) · Likes Rank #{item.likeRank} ({item.likesPts} pts)
                  </Text>
                  <Pressable
                    onPress={() => toggleLikeEntry(item.id)}
                    style={[st.voteBtn, { backgroundColor: item.liked ? "#FF521B" : c.surface2 }]}
                  >
                    <Ionicons name={item.liked ? "heart" : "heart-outline"} size={14} color={item.liked ? "#FFF" : c.label} />
                    <Text style={{ color: item.liked ? "#FFF" : c.label, fontSize: 12, fontWeight: "700" }}>
                      {item.likes}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* TAB 4: RULES, JUDGES & TIMELINE */}
        {subTab === "Rules & Judges" && (
          <View style={{ gap: 14 }}>
            {/* Judging Rubric */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <Text style={[st.secTitle, { color: c.label }]}>Judging Rubric (100 Points)</Text>
              {RUBRIC.map((r) => (
                <View key={r.label} style={{ gap: 4 }}>
                  <View style={st.rowBetween}>
                    <Text style={{ color: c.label, fontSize: 12.5, fontWeight: "600" }}>{r.label}</Text>
                    <Text style={{ color: c.label2, fontSize: 12.5, fontWeight: "700" }}>{r.pct}%</Text>
                  </View>
                  <View style={[st.progTrack, { backgroundColor: c.surface2 }]}>
                    <View style={[st.progFill, { width: `${r.pct}%`, backgroundColor: r.color }]} />
                  </View>
                </View>
              ))}
            </View>

            {/* Expert Judging Panel */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <Text style={[st.secTitle, { color: c.label }]}>Expert Judging Panel</Text>
              {JUDGES.map((j) => (
                <View key={j.name} style={[st.judgeRow, { borderColor: c.border }]}>
                  <View style={st.judgeAvatar}>
                    <Ionicons name="person" size={16} color="#141418" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: c.label, fontSize: 13.5, fontWeight: "700" }}>{j.name}</Text>
                    <Text style={{ color: c.label2, fontSize: 12 }}>{j.role}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* Challenge Timeline */}
            <View style={[st.card, { backgroundColor: c.card, borderColor: c.border }]}>
              <Text style={[st.secTitle, { color: c.label }]}>1-Month Challenge Timeline</Text>
              {TIMELINE.map((t) => (
                <View key={t.date} style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
                  <View style={st.timeBadge}>
                    <Text style={st.timeBadgeT}>{t.date}</Text>
                  </View>
                  <Text style={{ flex: 1, color: c.label, fontSize: 13, fontWeight: "600" }}>
                    {t.title}
                  </Text>
                </View>
              ))}
              <Text style={{ color: c.label3, fontSize: 11, marginTop: 4 }}>
                Note: This promotion is in no way sponsored, endorsed, or administered by Instagram. TDS applies as per Indian law on the ₹1,00,000 Grand Prize.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 },
  pageTitle: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  interestBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  heroCard: {
    backgroundColor: "#141418",
    borderRadius: 20,
    padding: 16,
    gap: 10,
    marginBottom: 14,
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,82,27,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FF521B" },
  livePillT: { color: "#FF845B", fontSize: 10.5, fontWeight: "800", letterSpacing: 0.4 },
  hashT: { color: "#F7D347", fontSize: 12, fontWeight: "800" },
  heroTitle: { color: "#FFF", fontSize: 20, fontWeight: "800", letterSpacing: -0.3 },
  heroSub: { color: "rgba(255,255,255,0.78)", fontSize: 12.5, lineHeight: 18 },
  prizeRow: { flexDirection: "row", gap: 8, marginTop: 2 },
  prizeBox: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  prizeVal: { color: "#F7D347", fontSize: 14, fontWeight: "800" },
  prizeLbl: { color: "rgba(255,255,255,0.75)", fontSize: 10.5, marginTop: 2, textAlign: "center" },
  heroActions: { flexDirection: "row", gap: 8, marginTop: 4 },
  heroPrimaryBtn: {
    flex: 1,
    backgroundColor: "#F7D347",
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: "center",
  },
  heroPrimaryT: { color: "#141418", fontSize: 13, fontWeight: "800" },
  heroSecBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  heroSecT: { color: "#FFF", fontSize: 12, fontWeight: "700" },
  subTabRow: { gap: 8, paddingBottom: 14 },
  subTabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },
  secTitle: { fontSize: 15, fontWeight: "800" },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  progTrack: { height: 7, borderRadius: 999, overflow: "hidden" },
  progFill: { height: 7, borderRadius: 999, backgroundColor: "#10B981" },
  updateRow: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 6,
  },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeT: { color: "#FFF", fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  wkPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  entryCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 10,
  },
  rankCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#FF521B",
    alignItems: "center",
    justifyContent: "center",
  },
  rankCircleT: { color: "#FFF", fontSize: 12, fontWeight: "800" },
  scorePill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  voteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  typePill: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 10 },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  submitBtn: {
    backgroundColor: "#FF521B",
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 4,
  },
  submitBtnT: { color: "#FFF", fontSize: 14, fontWeight: "800" },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  judgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  judgeAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F7D347",
    alignItems: "center",
    justifyContent: "center",
  },
  timeBadge: {
    backgroundColor: "#FF521B",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    minWidth: 105,
    alignItems: "center",
  },
  timeBadgeT: { color: "#FFF", fontSize: 11, fontWeight: "700" },
});
