import { useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, Linking, StyleSheet } from "react-native";
import { User, Mail, Shield, Building2, CreditCard, Zap, LogOut, Globe, Info, ChevronRight } from "../../lib/icons";
import useAuthStore from "../../store/authStore";
import config from "../../constants/config";

function Row({ icon: Icon, iconColor = "#6366f1", label, value, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} disabled={!onPress} style={s.row}>
      <View style={[s.rowIcon, { backgroundColor: iconColor + "22" }]}>
        <Icon color={iconColor} size={16} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.rowLabel}>{label}</Text>
        <Text style={s.rowValue}>{value || "—"}</Text>
      </View>
      {onPress && <ChevronRight color="#475569" size={16} />}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user, tenant, quota, logout } = useAuthStore();
  const [loggingOut, setLoggingOut] = useState(false);

  const used = quota?.used || 0;
  const total = quota?.total || 1;
  const percent = Math.min((used / total) * 100, 100);
  const barColor = percent >= 90 ? "#ef4444" : percent >= 70 ? "#f59e0b" : "#10b981";

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: async () => { setLoggingOut(true); await logout(); } },
    ]);
  };

  return (
    <View style={s.flex}>
      <View style={s.header}><Text style={s.title}>Profile</Text></View>
      <ScrollView style={s.flex} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>

        {/* Avatar */}
        <View style={s.avatarBox}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{user?.name?.[0]?.toUpperCase() || "U"}</Text>
          </View>
          <Text style={s.userName}>{user?.name}</Text>
          <Text style={s.userEmail}>{user?.email}</Text>
          <View style={s.roleBadge}><Text style={s.roleText}>{user?.role}</Text></View>
        </View>

        {/* Workspace */}
        <Text style={s.sectionLabel}>WORKSPACE</Text>
        <View style={s.card}>
          <Row icon={Building2} iconColor="#8b5cf6" label="Tenant" value={tenant?.name} />
          <Row icon={CreditCard} iconColor="#10b981" label="Plan" value={tenant?.plan?.name} />
          <Row icon={Shield} iconColor="#6366f1" label="Status" value={tenant?.status} />
        </View>

        {/* Quota */}
        <Text style={s.sectionLabel}>TOKEN USAGE</Text>
        <View style={[s.card, { padding: 14 }]}>
          <View style={s.quotaRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Zap color="#6366f1" size={13} />
              <Text style={s.quotaText}>{(used / 1000).toFixed(0)}K / {(total / 1000).toFixed(0)}K tokens</Text>
            </View>
            <Text style={s.quotaPercent}>{percent.toFixed(0)}%</Text>
          </View>
          <View style={s.barBg}>
            <View style={[s.barFill, { width: `${percent}%`, backgroundColor: barColor }]} />
          </View>
        </View>

        {/* Account */}
        <Text style={s.sectionLabel}>ACCOUNT</Text>
        <View style={s.card}>
          <Row icon={User} label="Name" value={user?.name} />
          <Row icon={Mail} label="Email" value={user?.email} />
        </View>

        {/* Links */}
        <Text style={s.sectionLabel}>LINKS</Text>
        <View style={s.card}>
          <Row icon={CreditCard} iconColor="#f59e0b" label="Billing & Plans" value="Manage subscription" onPress={() => Linking.openURL("https://ai.murad.bd/billing")} />
          <Row icon={Globe} iconColor="#10b981" label="Web Dashboard" value="ai.murad.bd" onPress={() => Linking.openURL("https://ai.murad.bd")} />
        </View>

        {/* App info */}
        <Text style={s.sectionLabel}>APP INFO</Text>
        <View style={s.card}>
          <Row icon={Info} iconColor="#475569" label="Version" value="1.0.0" />
          <Row icon={Info} iconColor="#475569" label="API" value={config.API_BASE} />
        </View>

        {/* Logout */}
        <TouchableOpacity style={[s.logoutBtn, loggingOut && s.btnDisabled]} onPress={handleLogout} disabled={loggingOut}>
          <LogOut color="#fff" size={18} />
          <Text style={s.logoutText}>{loggingOut ? "Signing out..." : "Sign Out"}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0f172a" },
  header: { paddingTop: 56, paddingHorizontal: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#1e293b" },
  title: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  avatarBox: { alignItems: "center", paddingVertical: 24 },
  avatar: { width: 80, height: 80, backgroundColor: "#4f46e5", borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarText: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  userName: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  userEmail: { color: "#94a3b8", fontSize: 14, marginTop: 2 },
  roleBadge: { backgroundColor: "#4f46e522", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, marginTop: 8 },
  roleText: { color: "#818cf8", fontSize: 12, fontWeight: "600" },
  sectionLabel: { color: "#64748b", fontSize: 11, fontWeight: "700", letterSpacing: 1, marginBottom: 6, marginTop: 8 },
  card: { backgroundColor: "#1e293b", borderRadius: 14, marginBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", padding: 12, borderBottomWidth: 1, borderBottomColor: "#334155" },
  rowIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", marginRight: 12 },
  rowLabel: { color: "#64748b", fontSize: 11 },
  rowValue: { color: "#fff", fontSize: 14, fontWeight: "500", marginTop: 1 },
  quotaRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  quotaText: { color: "#94a3b8", fontSize: 12 },
  quotaPercent: { color: "#94a3b8", fontSize: 12, fontWeight: "600" },
  barBg: { height: 6, backgroundColor: "#334155", borderRadius: 999, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 999 },
  logoutBtn: { backgroundColor: "#dc2626", borderRadius: 12, paddingVertical: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  logoutText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
