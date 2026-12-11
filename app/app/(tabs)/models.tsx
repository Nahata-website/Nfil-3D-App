import { View } from "react-native";
import { useColors } from "../../lib/theme";
import Header from "../../components/Header";
import ModelsContent from "../../components/ModelsContent";

export default function Models() {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header />
      <ModelsContent />
    </View>
  );
}
