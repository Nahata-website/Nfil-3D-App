import { View, Text, StyleSheet } from "react-native";
export default function Home() {
  return (<View style={s.w}><Text style={s.t}>NFIL3D</Text><Text style={s.p}>Home feed — hero carousel, quick actions and Explore Our Range render here (ported from the prototype).</Text></View>);
}
const s = StyleSheet.create({ w:{flex:1,backgroundColor:"#fff",padding:16,paddingTop:56}, t:{fontSize:28,fontWeight:"800"}, p:{color:"#6C6C70",marginTop:8} });
