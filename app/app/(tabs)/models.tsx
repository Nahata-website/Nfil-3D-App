// Models: Live Competitions, User STL Uploads & Downloads, and nfil3d.com 3D model collections.
import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Linking,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../../lib/theme";
import { supabase } from "../../lib/supabase";
import { useLayout } from "../../lib/layout";
import Header, { HEADER_H } from "../../components/Header";
import { itemKind } from "../../lib/catalog";

type Collection = { id: string; name: string; image_url: string; source_url: string | null };
type UserModel = {
  id: string;
  title: string;
  author: string;
  category: string;
  material: string;
  fileName: string;
  fileData?: string;
  imageUri?: string;
  votes: number;
  downloads: number;
  isCompetition?: boolean;
};

const cleanName = (n: string) => n.replace(/^[^\p{L}\p{N}]+/u, "").trim();

const STORAGE_KEY = "nfil3d_community_models_v1";

const DEFAULT_COMMUNITY: UserModel[] = [
  {
    id: "c1",
    title: "Low-Poly Spiral Vase",
    author: "@aarav_prints",
    category: "Household",
    material: "NFIL3D HS PLA+ Rainbow",
    fileName: "spiral-vase.stl",
    votes: 48,
    downloads: 134,
    isCompetition: true,
  },
  {
    id: "c2",
    title: "Mini-N Cable Chain Clip",
    author: "@meera_3d",
    category: "3D Printer Parts",
    material: "PETG Raven Black",
    fileName: "mini-n-clip.stl",
    votes: 35,
    downloads: 92,
    isCompetition: true,
  },
  {
    id: "c3",
    title: "Desk Hex Pen Holder",
    author: "@dev_maker",
    category: "Tools",
    material: "Matte HS PLA+ Blue",
    fileName: "hex-pen-holder.stl",
    votes: 29,
    downloads: 76,
    isCompetition: false,
  },
];

type Cat = { key: string; label: string; icon: any; tint: string };
const CATEGORIES: Cat[] = [
  { key: "christmas", label: "Christmas", icon: "snow-outline", tint: "#E5484D" },
  { key: "household", label: "Household", icon: "home-outline", tint: "#0090FF" },
  { key: "toys", label: "Toys & Games", icon: "game-controller-outline", tint: "#8E4EC6" },
  { key: "tools", label: "Tools", icon: "construct-outline", tint: "#F76B15" },
  { key: "diy", label: "Hobbies & DIY", icon: "hammer-outline", tint: "#12A594" },
  { key: "printer-parts", label: "3D Printer Parts", icon: "print-outline", tint: "#1C2024" },
  { key: "art", label: "Art", icon: "color-palette-outline", tint: "#D6409F" },
  { key: "miniatures", label: "Miniatures", icon: "dice-outline", tint: "#AB6400" },
];
const FEEDS = ["For You", "Competitions", "My Uploads"] as const;

function downloadStl(model: UserModel) {
  const stlAscii =
    model.fileData ||
    `solid ${model.title.replace(/\s+/g, "_")}\n` +
      `facet normal 0 0 1\n  outer loop\n    vertex 0 0 0\n    vertex 20 0 0\n    vertex 10 20 0\n  endloop\nendfacet\n` +
      `endsolid ${model.title.replace(/\s+/g, "_")}\n`;
  if (Platform.OS === "web" && typeof document !== "undefined") {
    const blob = new Blob([stlAscii], { type: "model/stl" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = model.fileName || "model.stl";
    a.click();
    URL.revokeObjectURL(url);
  } else {
    Alert.alert("STL Ready", `Downloading ${model.fileName} (${model.material})`);
  }
}

export default function Models() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { contentW, isTablet } = useLayout();
  const [feed, setFeed] = useState<(typeof FEEDS)[number]>("For You");
  const [cat, setCat] = useState<string | null>(null);
  const cols = contentW >= 900 ? 4 : isTablet ? 3 : 2;
  const tileW = Math.max(120, Math.floor((contentW - 18 * 2 - (cols - 1) * 12) / cols));
  const current = CATEGORIES.find((x) => x.key === cat) ?? null;

  const [collections, setCollections] = useState<Collection[]>([]);
  const [userModels, setUserModels] = useState<UserModel[]>(DEFAULT_COMMUNITY);
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  // Upload form state
  const [title, setTitle] = useState("");
  const [material, setMaterial] = useState("NFIL3D PLA+");
  const [uploadCat, setUploadCat] = useState("Household");
  const [fileName, setFileName] = useState("");
  const [fileData, setFileData] = useState<string | undefined>(undefined);
  const [imageUri, setImageUri] = useState<string | undefined>(undefined);
  const [enterComp, setEnterComp] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from("products").select("id,name,image_url,source_url,category").order("name");
        setCollections(((data as any[]) ?? []).filter((p) => itemKind(p) === "model"));
      } catch {}
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) setUserModels(parsed);
        }
      } catch {}
    })();
  }, []);

  const persistModels = async (next: UserModel[]) => {
    setUserModels(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const toggleVote = (id: string) => {
    const already = votedIds.includes(id);
    setVotedIds((prev) => (already ? prev.filter((x) => x !== id) : [...prev, id]));
    const next = userModels.map((m) => (m.id === id ? { ...m, votes: m.votes + (already ? -1 : 1) } : m));
    void persistModels(next);
  };

  const handleDownload = (m: UserModel) => {
    downloadStl(m);
    const next = userModels.map((x) => (x.id === m.id ? { ...x, downloads: x.downloads + 1 } : x));
    void persistModels(next);
  };

  async function pickPhoto() {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
    }
  }

  function pickStlWeb() {
    if (Platform.OS !== "web" || typeof document === "undefined") {
      setFileName("custom-model.stl");
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".stl,.obj,.3mf";
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return;
      setFileName(f.name);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") setFileData(reader.result);
      };
      reader.readAsText(f);
    };
    input.click();
  }

  function submitUpload() {
    if (!title.trim()) {
      Alert.alert("Missing title", "Enter a name for your 3D model.");
      return;
    }
    const created: UserModel = {
      id: "u-" + Date.now(),
      title: title.trim(),
      author: "You",
      category: uploadCat,
      material: material.trim() || "NFIL3D PLA+",
      fileName: fileName || title.trim().toLowerCase().replace(/\s+/g, "-") + ".stl",
      fileData,
      imageUri,
      votes: 1,
      downloads: 0,
      isCompetition: enterComp,
    };
    void persistModels([created, ...userModels]);
    setTitle("");
    setFileName("");
    setFileData(undefined);
    setImageUri(undefined);
    setModalOpen(false);
    setFeed(enterComp ? "Competitions" : "My Uploads");
  }

  const visibleUserModels = userModels.filter((m) => {
    if (feed === "Competitions" && !m.isCompetition) return false;
    if (feed === "My Uploads" && m.author !== "You") return false;
    if (current && !m.category.toLowerCase().includes(current.label.toLowerCase().split(" ")[0])) return false;
    return true;
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + HEADER_H + 14, paddingBottom: 96, gap: 18, maxWidth: contentW, width: "100%", alignSelf: "center" }}
      >
        <View style={[styles.row, { paddingHorizontal: 18 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: c.label }]}>Models</Text>
            <Text style={{ color: c.label2, fontSize: 13 }}>Competitions, user STL uploads &amp; downloads</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => setModalOpen(true)} style={[styles.share, { backgroundColor: "#FF521B" }]}>
            <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13.5 }}>Upload STL</Text>
          </Pressable>
        </View>

        {/* For You / Competitions / My Uploads */}
        <View style={[styles.seg, { backgroundColor: c.fill, marginHorizontal: 18 }]}>
          {FEEDS.map((f) => {
            const on = feed === f;
            return (
              <Pressable
                key={f}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setFeed(f)}
                style={[styles.segBtn, on && { backgroundColor: c.card }]}
              >
                <Text style={{ color: on ? c.label : c.label2, fontWeight: "700", fontSize: 12.5 }}>{f}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Live Competition Banner */}
        <View style={{ paddingHorizontal: 18 }}>
          <View style={styles.compCard}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={styles.compBadge}>
                <View style={styles.compDot} />
                <Text style={styles.compBadgeT}>LIVE COMPETITION</Text>
              </View>
              <Ionicons name="trophy" size={20} color="#F7D347" />
            </View>
            <Text style={styles.compTitle}>Monthly NFIL3D Print Challenge</Text>
            <Text style={styles.compSub}>Upload your own .STL or print photo — top voted wins 3kg NFIL3D PLA+!</Text>
            <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
              <Pressable style={styles.compBtn} onPress={() => { setEnterComp(true); setModalOpen(true); }}>
                <Text style={styles.compBtnT}>Submit Entry +</Text>
              </Pressable>
              <Pressable style={styles.compSecBtn} onPress={() => setFeed("Competitions")}>
                <Text style={styles.compSecBtnT}>View Entries ({userModels.filter((x) => x.isCompetition).length})</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Category chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
          {[{ key: null, label: "All", icon: "apps-outline" } as any, ...CATEGORIES].map((x) => {
            const on = cat === x.key;
            return (
              <Pressable
                key={x.label}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setCat(x.key)}
                style={[styles.chip, { backgroundColor: on ? c.chipOn : c.fill }]}
              >
                <Ionicons name={x.icon} size={14} color={on ? c.chipOnFg : c.label} />
                <Text style={{ color: on ? c.chipOnFg : c.label, fontWeight: "600", fontSize: 13 }}>{x.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Community & User STL Uploads */}
        <View style={{ paddingHorizontal: 18, gap: 10 }}>
          <View style={[styles.row, { alignItems: "baseline" }]}>
            <Text style={{ color: c.label, fontWeight: "700", fontSize: 17, flex: 1 }}>
              {feed === "Competitions" ? "Competition Entries" : feed === "My Uploads" ? "Your Uploaded Files" : "Live User Uploads"}
            </Text>
            <Text style={{ color: c.label2, fontSize: 12.5 }}>{visibleUserModels.length} STL files</Text>
          </View>

          {visibleUserModels.length === 0 ? (
            <View style={[styles.empty, { backgroundColor: c.fill }]}>
              <Ionicons name="cloud-upload-outline" size={30} color={c.label2} />
              <Text style={{ color: c.label, fontWeight: "700", fontSize: 16 }}>No uploads here yet</Text>
              <Text style={{ color: c.label2, textAlign: "center", fontSize: 13 }}>
                Upload your .STL model to share or enter the competition.
              </Text>
              <Pressable style={[styles.cta, { backgroundColor: c.accent }]} onPress={() => setModalOpen(true)}>
                <Text style={{ color: "#111", fontWeight: "800" }}>Upload STL</Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {visibleUserModels.map((m) => {
                const voted = votedIds.includes(m.id);
                return (
                  <View key={m.id} style={[styles.userCard, { backgroundColor: c.card, borderColor: c.sep }]}>
                    {m.imageUri ? (
                      <Image source={{ uri: m.imageUri }} style={styles.thumb} contentFit="cover" />
                    ) : (
                      <View style={[styles.thumb, { backgroundColor: c.fill, alignItems: "center", justifyContent: "center" }]}>
                        <Ionicons name="cube-outline" size={24} color="#FF521B" />
                      </View>
                    )}
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Text numberOfLines={1} style={{ color: c.label, fontWeight: "700", fontSize: 14.5, flex: 1 }}>{m.title}</Text>
                        {m.isCompetition && (
                          <View style={styles.entryTag}><Text style={styles.entryTagT}>CHALLENGE</Text></View>
                        )}
                      </View>
                      <Text numberOfLines={1} style={{ color: c.label2, fontSize: 12 }}>
                        {m.author} · {m.material}
                      </Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
                        <Pressable
                          onPress={() => toggleVote(m.id)}
                          style={[styles.miniBtn, { backgroundColor: voted ? "#F7D347" : c.fill }]}
                        >
                          <Ionicons name="arrow-up" size={13} color={voted ? "#141416" : c.label} />
                          <Text style={{ color: voted ? "#141416" : c.label, fontSize: 12, fontWeight: "700" }}>{m.votes}</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => handleDownload(m)}
                          style={[styles.miniBtn, { backgroundColor: "#141416" }]}
                        >
                          <Ionicons name="download-outline" size={13} color="#FFFFFF" />
                          <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                            STL ({m.downloads})
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Model collections from nfil3d.com */}
        {!current && feed === "For You" && collections.length > 0 && (
          <View style={{ paddingHorizontal: 18, gap: 10 }}>
            <View style={[styles.row, { alignItems: "baseline" }]}>
              <Text style={{ color: c.label, fontWeight: "700", fontSize: 17, flex: 1 }}>Model collections</Text>
              <Text style={{ color: c.label2, fontSize: 13 }}>{collections.length} on nfil3d.com</Text>
            </View>
            <View style={styles.grid}>
              {collections.map((m) => (
                <Pressable
                  key={m.id}
                  accessibilityRole="link"
                  accessibilityLabel={cleanName(m.name)}
                  onPress={() => m.source_url && Linking.openURL(m.source_url)}
                  style={{ width: tileW, gap: 6 }}
                >
                  <View style={[styles.cover, { backgroundColor: c.fill }]}>
                    <Image source={{ uri: m.image_url }} style={{ width: "100%", height: "100%" }} contentFit="cover" transition={120} />
                    <View style={styles.freeTag}>
                      <Ionicons name="download-outline" size={11} color="#1E6B34" />
                      <Text style={{ color: "#1E6B34", fontSize: 10, fontWeight: "800" }}>FREE</Text>
                    </View>
                  </View>
                  <Text numberOfLines={2} style={{ color: c.label, fontWeight: "600", fontSize: 13, lineHeight: 17 }}>
                    {cleanName(m.name)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Upload STL Modal */}
      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card }]}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ color: c.label, fontSize: 19, fontWeight: "800" }}>Upload Your 3D Model</Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={c.label2} />
              </Pressable>
            </View>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Model name (e.g. Articulated Dragon)"
              placeholderTextColor={c.label2}
              style={[styles.modalIn, { color: c.label, backgroundColor: c.fill }]}
            />
            <TextInput
              value={material}
              onChangeText={setMaterial}
              placeholder="Filament used (e.g. NFIL3D PLA+)"
              placeholderTextColor={c.label2}
              style={[styles.modalIn, { color: c.label, backgroundColor: c.fill }]}
            />

            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable onPress={pickStlWeb} style={[styles.pickBtn, { backgroundColor: c.fill, flex: 1 }]}>
                <Ionicons name="document-attach-outline" size={18} color="#FF521B" />
                <Text numberOfLines={1} style={{ color: c.label, fontSize: 12.5, fontWeight: "600", flex: 1 }}>
                  {fileName || "Attach .STL file"}
                </Text>
              </Pressable>
              <Pressable onPress={pickPhoto} style={[styles.pickBtn, { backgroundColor: c.fill, flex: 1 }]}>
                <Ionicons name="image-outline" size={18} color="#3B82F6" />
                <Text numberOfLines={1} style={{ color: c.label, fontSize: 12.5, fontWeight: "600", flex: 1 }}>
                  {imageUri ? "Photo added ✓" : "Add photo"}
                </Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => setEnterComp((v) => !v)}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 }}
            >
              <Ionicons name={enterComp ? "checkbox" : "square-outline"} size={20} color="#FF521B" />
              <Text style={{ color: c.label, fontSize: 13.5, fontWeight: "600" }}>
                Enter Monthly 3D Print Competition
              </Text>
            </Pressable>

            <Pressable onPress={submitUpload} style={styles.publishBtn}>
              <Text style={{ color: "#141416", fontSize: 15, fontWeight: "800" }}>Publish Model</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 12 },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  share: { flexDirection: "row", alignItems: "center", gap: 6, height: 38, paddingHorizontal: 14, borderRadius: 999 },
  seg: { flexDirection: "row", borderRadius: 12, padding: 3 },
  segBtn: { flex: 1, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  compCard: {
    backgroundColor: "#FF521B",
    borderRadius: 24,
    padding: 18,
    gap: 8,
  },
  compBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(255,255,255,0.22)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4,
  },
  compDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#F7D347" },
  compBadgeT: { color: "#FFFFFF", fontSize: 10.5, fontWeight: "800", letterSpacing: 0.4 },
  compTitle: { color: "#FFFFFF", fontSize: 19, fontWeight: "800", letterSpacing: -0.3 },
  compSub: { color: "rgba(255,255,255,0.9)", fontSize: 12.5, lineHeight: 18 },
  compBtn: { backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  compBtnT: { color: "#141416", fontSize: 12.5, fontWeight: "800" },
  compSecBtn: { backgroundColor: "rgba(0,0,0,0.24)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9 },
  compSecBtnT: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "700" },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 999 },
  userCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 18, padding: 12, borderWidth: StyleSheet.hairlineWidth,
  },
  thumb: { width: 58, height: 58, borderRadius: 14 },
  entryTag: { backgroundColor: "rgba(255,82,27,0.14)", borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  entryTagT: { fontSize: 9.5, fontWeight: "800", color: "#FF521B" },
  miniBtn: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  cover: { aspectRatio: 1, borderRadius: 16, overflow: "hidden", position: "relative" },
  freeTag: {
    position: "absolute", top: 8, left: 8, flexDirection: "row", alignItems: "center", gap: 3,
    backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3,
  },
  empty: { alignItems: "center", gap: 10, padding: 24, borderRadius: 20 },
  cta: { marginTop: 6, height: 44, paddingHorizontal: 20, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end", padding: 16 },
  modalCard: { borderRadius: 24, padding: 20, gap: 12 },
  modalIn: { height: 46, borderRadius: 14, paddingHorizontal: 14, fontSize: 14.5 },
  pickBtn: { flexDirection: "row", alignItems: "center", gap: 8, height: 44, borderRadius: 14, paddingHorizontal: 12 },
  publishBtn: { height: 48, borderRadius: 999, backgroundColor: "#F7D347", alignItems: "center", justifyContent: "center", marginTop: 4 },
});
