import { View, Text, StyleSheet } from "react-native";
export default function Learn(){return(<View style={s.w}><Text style={s.t}>Learn</Text><Text style={s.p}>Quiz + guides.</Text></View>);}
const s = StyleSheet.create({ w:{flex:1,backgroundColor:"#fff",padding:16,paddingTop:56}, t:{fontSize:28,fontWeight:"800"}, p:{color:"#6C6C70",marginTop:8} });
