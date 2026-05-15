import { useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  Alert, Linking, StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  User, Mail, Shield, Building2, CreditCard,
  Zap, LogOut, Globe, Info, ChevronRight, Settings,
} from "../../lib/icons";
import useAuthStore from "../../store/authStore";

function Section({ title }) {
  return <Text style={s.sectionLabel}>{title}</Text>;
}

function Row({ icon: Icon, iconColor = "#6366f1", label, value, onPress, danger }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      style={[s.row, danger && s.rowDanger]}
      activeOpacity={0.7}
    >
      <View style={[s.rowIcon, { backgroundColor: (danger ? "#ef4444" : iconColor) + "22" }]}>
        <Icon color={danger ? "#ef4444" : iconColor} size={17} />
      </View>
      <View style={{ flex: 1 }}>
        {label && <Text style={[s.rowLabel, danger && { color: "#f87171" }]}>{label}</Text>}
        {value && <Text style={[s.rowValue, danger && { color: "#fca5a5" }]}>{value}</Text>}
      </View>
      {onPress && !danger && <ChevronRight color="#2d3f55" size={16} />}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, tenant, quota, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);

  const used    = quota?.used    || 0;
  const total   = quota?.total   || 1;
  const percent = Math.min((used / total) * 100, 100);
  const barColor = percent >= 90 ? "#ef4444" : percent >= 70 ? "#f59e0b" : "#10b981";

  const fmt = (n) =>
    n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` :
    n >= 1_000     ? `${(n / 1_000).toFixed(0)}K`     : String(n);

  const planColor = {
    Starter: "#6366f1", Pro: "#10b981", Enterprise: "#f59e0b",
  }[tenant?.plan?.name] || "#6366f1";

  const statusColor = {
    active: "#10b981", trial: "#f59e0b", suspended: "#ef4444",
  }[tenant?.status] || "#64748b";

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out", style: "destructive",
        onPress: async () => {
          setLoggingOut(true);
          await logout();
        },
      },
    ]);
  };

  return (
    <View style={[s.flex, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        style={s.flex}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar card */}
        <View style={s.avatarCard}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{user?.name?.[0]?.toUpperCase() || "U"}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.userName}>{user?.name}</Text>
            <Text style={s.userEmail}>{user?.email}</Text>
            <View style={s.badgeRow}>
              {tenant?.plan?.name && (
                <View style={[s.badge, { backgroundColor: planColor + "22", borderColor: planColor + "44" }]}>
                  <Text style={[s.badgeText, { color: planColor }]}>{tenant.plan.name}</Text>
                </View>
              )}
              <View style={[s.badge, { backgroundColor: "#33415522", borderColor: "#47556944" }]}>
                <Text style={[s.badgeText, { color: "#94a3b8" }]}>{user?.role}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Token usage */}
        {quota && (
          <View style={s.quotaCard}>
            <View style={s.quotaHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Zap color={percent >= 90 ? "#ef4444" : "#6366f1"} size={15} />
                <Text style={s.quotaTitle}>Token Usage</Text>
              </View>
              <Text style={[s.quotaPercent, percent >= 90 && { color: "#ef4444" }]}>
                {percent.toFixed(0)}%
              </Text>
            </View>
            <View style={s.barBg}>
              <View style={[s.barFill, { width: `${percent}%`, backgroundColor: barColor }]} />
            </View>
            <Text style={s.quotaText}>{fmt(used)} used of {fmt(total)} tokens</Text>
            {quota?.exceeded && (
              <Text style={s.quotaOver}>Quota exceeded — please upgrade your plan</Text>
            )}
          </View>
        )}

        {/* Workspace */}
        <Section title="WORKSPACE" />
        <View style={s.card}>
          <Row icon={Building2} iconColor="#8b5cf6" label="Workspace"  value={tenant?.name || "—"} />
          <Row icon={CreditCard} iconColor="#10b981"  label="Plan"       value={tenant?.plan?.name || "—"} />
          <Row
            icon={Shield}
            iconColor={statusColor}
            label="Status"
            value={tenant?.status ? tenant.status.charAt(0).toUpperCase() + tenant.status.slice(1) : "—"}
          />
        </View>

        {/* Account */}
        <Section title="ACCOUNT" />
        <View style={s.card}>
          <Row icon={User} iconColor="#6366f1" label="Name"  value={user?.name} />
          <Row icon={Mail} iconColor="#6366f1" label="Email" value={user?.email} />
          <Row icon={Shield} iconColor="#6366f1" label="Role" value={user?.role} />
        </View>

        {/* Links */}
        <Section title="LINKS" />
        <View style={s.card}>
          <Row
            icon={CreditCard} iconColor="#f59e0b"
            label="Billing & Plans" value="Manage subscription"
            onPress={() => Linking.openURL("https://ai.murad.bd/billing")}
          />
          <Row
            icon={Settings} iconColor="#6366f1"
            label="Settings" value="Account & workspace settings"
            onPress={() => Linking.openURL("https://ai.murad.bd/settings")}
          />
          <Row
            icon={Globe} iconColor="#10b981"
            label="Web Dashboard" value="ai.murad.bd"
            onPress={() => Linking.openURL("https://ai.murad.bd")}
          />
        </View>

        {/* App info */}
        <Section title="APP INFO" />
        <View style={s.card}>
          <Row icon={Info} iconColor="#475569" label="Version" value="1.0.0" />
          <Row icon={Info} iconColor="#475569" label="API"     value="ai.murad.bd/api/v1" />
        </View>

        {/* Sign out */}
        <View style={[s.card, s.logoutCard]}>
          <Row
            icon={LogOut}
            label={loggingOut ? "Signing out..." : "Sign Out"}
            value="Tap to log out of EasyAI"
            onPress={loggingOut ? undefined : handleLogout}
            danger
          />
        </View>

      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  flex:   { flex: 1, backgroundColor: "#0a0f1e" },
  header: {
    paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8,
    borderBottomWidth: 1, borderBottomColor: "#1e293b",
  },
  headerTitle: { color: "#fff", fontSize: 24, fontWeight: "700" },

  avatarCard: {
    flexDirection: "row", alignItems: "center", gap: 16,
    margin: 16, backgroundColor: "#1a2332",
    borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: "#2d3f55",
  },
  avatar: {
    width: 64, height: 64, backgroundColor: "#4f46e5",
    borderRadius: 32, alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { color: "#fff", fontSize: 26, fontWeight: "700" },
  userName:   { color: "#fff", fontSize: 17, fontWeight: "700" },
  userEmail:  { color: "#64748b", fontSize: 13, marginTop: 2 },
  badgeRow:   { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" },
  badge:      { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  badgeText:  { fontSize: 11, fontWeight: "600" },

  quotaCard: {
    marginHorizontal: 16, marginBottom: 4,
    backgroundColor: "#1a2332", borderRadius: 16,
    padding: 16, borderWidth: 1, borderColor: "#2d3f55",
  },
  quotaHeader:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  quotaTitle:   { color: "#e2e8f0", fontSize: 14, fontWeight: "600" },
  quotaPercent: { color: "#94a3b8", fontSize: 13, fontWeight: "700" },
  barBg:        { height: 6, backgroundColor: "#0f172a", borderRadius: 999, overflow: "hidden", marginBottom: 8 },
  barFill:      { height: "100%", borderRadius: 999 },
  quotaText:    { color: "#64748b", fontSize: 12 },
  quotaOver:    { color: "#f87171", fontSize: 12, marginTop: 4 },

  sectionLabel: {
    color: "#475569", fontSize: 11, fontWeight: "700",
    letterSpacing: 1.2, marginLeft: 20, marginBottom: 6, marginTop: 12,
  },
  card: {
    marginHorizontal: 16, marginBottom: 4,
    backgroundColor: "#1a2332", borderRadius: 16,
    borderWidth: 1, borderColor: "#2d3f55", overflow: "hidden",
  },
  logoutCard: { borderColor: "#7f1d1d44", marginTop: 12, marginBottom: 8 },
  row: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "#0f172a66",
  },
  rowDanger: { backgroundColor: "#1a050511" },
  rowIcon: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: "center", justifyContent: "center", marginRight: 14,
  },
  rowLabel: { color: "#64748b", fontSize: 12 },
  rowValue: { color: "#e2e8f0", fontSize: 14, fontWeight: "500", marginTop: 1 },
});
