import { useEffect } from "react";
import { View, ActivityIndicator, Text } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import useAuthStore from "../store/authStore";

export default function RootLayout() {
  const { token, isLoading, loadFromStorage } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => { loadFromStorage(); }, []);

  useEffect(() => {
    if (isLoading) return;
    const inAuth = segments[0] === "(auth)";
    if (!token && !inAuth) router.replace("/auth/login");
    if (token && inAuth) router.replace("/(tabs)");
  }, [token, isLoading]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0f172a", alignItems: "center", justifyContent: "center" }}>
        <StatusBar style="light" />
        <Text style={{ color: "#6366f1", fontSize: 24, fontWeight: "bold", marginBottom: 16 }}>EasyAI</Text>
        <ActivityIndicator color="#6366f1" size="large" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
