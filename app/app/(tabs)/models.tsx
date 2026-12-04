import { View, Text, StyleSheet } from "react-native";
export default function Models(){return(<View style={s.w}><Text style={s.t}>Models</Text><Text style={s.p}>Community model feed — saved_models table backs likes/wishlist.</Text></View>);}
const s = StyleSheet.create({ w:{flex:1,backgroundColor:"#fff",padding:16,paddingTop:56}, t:{fontSize:28,fontWeight:"800"}, p:{color:"#6C6C70",marginTop:8} });
