import { useEffect } from "react";
import { Tabs } from "expo-router";
import { LayoutDashboard, FolderOpen, User } from "../../lib/icons";
import useAuthStore from "../../store/authStore";

export default function TabsLayout() {
  const fetchTenant = useAuthStore((s) => s.fetchTenant);

  useEffect(() => {
    const timer = setTimeout(() => { fetchTenant(); }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Let Expo Router handle safe area automatically
        tabBarStyle: {
          backgroundColor: "#0a0f1e",
          borderTopColor: "#1e293b",
          borderTopWidth: 1,
          // Do NOT set fixed height — let safe area handle it
          paddingBottom: 4,
          paddingTop: 6,
        },
        tabBarActiveTintColor:   "#6366f1",
        tabBarInactiveTintColor: "#475569",
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="projects"
        options={{
          title: "Projects",
          tabBarIcon: ({ color, size }) => <FolderOpen color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
