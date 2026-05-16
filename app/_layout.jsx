import { useEffect } from "react";
import { View, Text, Image, ActivityIndicator, StyleSheet } from "react-native";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import useAuthStore from "../store/authStore";

function SplashScreen() {
  return (
    <View style={s.splash}>
      <StatusBar style="light" />
      <Image
        source={require("../assets/logo.png")}
        style={s.logo}
        resizeMode="contain"
      />
      <ActivityIndicator color="#6366f1" size="large" style={{ marginTop: 32 }} />
    </View>
  );
}

export default function RootLayout() {
  const { token, isLoading, loadFromStorage } = useAuthStore();
  const router   = useRouter();
  const segments = useSegments();

  useEffect(() => {
    loadFromStorage();
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const seg0 = segments[0] ?? "";
    const inAuth = seg0 === "auth" || seg0 === "(auth)";
    console.log("[Layout] token:", token ? "yes" : "no", "seg0:", seg0);
    if (!token && !inAuth) {
      console.log("[Layout] → redirect to login");
      router.replace("/auth/login");
    } else if (token && inAuth) {
      console.log("[Layout] → redirect to tabs");
      router.replace("/(tabs)");
    }
  }, [token, isLoading, segments[0]]);

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <>
      <StatusBar style="light" />
      <Slot />
    </>
  );
}

const s = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: "#0a0f1e",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 220,
    height: 220,
  },
});