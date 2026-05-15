import { useEffect } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { Slot, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import useAuthStore from "../store/authStore";

function SplashScreen() {
  return (
    <View style={s.splash}>
      <StatusBar style="light" />
      <View style={s.logoBox}>
        <Text style={s.logoLetter}>E</Text>
      </View>
      <Text style={s.appName}>EasyAI</Text>
      <Text style={s.tagline}>Your AI Workspace</Text>
      <ActivityIndicator color="#6366f1" size="large" style={{ marginTop: 40 }} />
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

    // Check both "(auth)" folder group and plain "auth" folder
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
    flex: 1, backgroundColor: "#0a0f1e",
    alignItems: "center", justifyContent: "center",
  },
  logoBox: {
    width: 80, height: 80, backgroundColor: "#4f46e5",
    borderRadius: 24, alignItems: "center", justifyContent: "center",
    marginBottom: 16,
  },
  logoLetter: { color: "#fff", fontSize: 40, fontWeight: "900" },
  appName:    { color: "#fff", fontSize: 32, fontWeight: "800" },
  tagline:    { color: "#475569", fontSize: 15, marginTop: 6 },
});
