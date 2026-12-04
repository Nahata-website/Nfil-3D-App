import { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { supabase } from "../../lib/supabase";
export default function Profile(){
  const [pts,setPts]=useState(0);
  useEffect(()=>{(async()=>{const {data}=await supabase.from("profiles").select("points").single(); setPts(data?.points??0);})();},[]);
  return(<View style={s.w}><Text style={s.t}>Profile</Text><Text style={s.p}>N-Coins: {pts}</Text>
    <Pressable style={s.btn} onPress={()=>supabase.auth.signOut()}><Text style={s.b}>Sign out</Text></Pressable></View>);
}
const s = StyleSheet.create({ w:{flex:1,backgroundColor:"#fff",padding:16,paddingTop:56}, t:{fontSize:28,fontWeight:"800"}, p:{color:"#6C6C70",marginTop:8}, btn:{marginTop:24,backgroundColor:"#F2F2F7",padding:14,borderRadius:12,alignItems:"center"}, b:{fontWeight:"700"} });
