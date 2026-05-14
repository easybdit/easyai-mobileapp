import { useState, useEffect, useCallback } from "react";
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { FolderOpen, MessageSquare, Zap, CreditCard, Plus, ArrowRight, TrendingUp } from "../../lib/icons";
import useAuthStore from "../../store/authStore";
import useProjectStore from "../../store/projectStore";
import dayjs from "dayjs";

function StatCard({ icon: Icon, iconColor, label, value, subtitle }) {
  return (
    <View style={[s.statCard, { borderColor: iconColor + "33" }]}>
      <View style={[s.statIcon, { backgroundColor: iconColor + "22" }]}>
        <Icon color={iconColor} size={18} />
      </View>
      <Text style={s.statValue}>{value ?? "—"}</Text>
      <Text style={s.statLabel}>{label}</Text>
      {subtitle ? <Text style={s.statSub}>{subtitle}</Text> : null}
    </View>
  );
}

export default function DashboardScreen() {
  const router = useRouter();
  const { user, tenant, quota, fetchTenant } = useAuthStore();
  const { projects, fetchProjects } = useProjectStore();
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    await Promise.all([fetchProjects(), fetchTenant()]);
  }, []);

  useEffect(() => { load(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const totalChats = projects.reduce((sum, p) => sum + (p.chats_count || 0), 0);
  const used = quota?.used || 0;
  const total = quota?.total || 1;
  const percent = Math.min((used / total) * 100, 100);
  const barColor = percent >= 90 ? "#ef4444" : percent >= 70 ? "#f59e0b" : "#10b981";

  return (
    <View style={s.flex}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerSub}>Welcome back,</Text>
          <Text style={s.headerName}>{user?.name}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={s.tenantName}>{tenant?.name}</Text>
          <View style={s.planBadge}>
            <Text style={s.planText}>{tenant?.plan?.name || "—"}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={s.flex}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* Quota bar */}
        <View style={s.quotaBox}>
          <View style={s.quotaRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Zap color={quota?.exceeded ? "#ef4444" : "#6366f1"} size={13} />
              <Text style={s.quotaText}>
                {(used / 1000).toFixed(0)}K / {(total / 1000).toFixed(0)}K tokens
              </Text>
            </View>
            <Text style={[s.quotaPercent, quota?.exceeded && { color: "#ef4444" }]}>
              {percent.toFixed(0)}%
            </Text>
          </View>
          <View style={s.barBg}>
            <View style={[s.barFill, { width: `${percent}%`, backgroundColor: barColor }]} />
          </View>
          {quota?.exceeded ? <Text style={s.quotaOver}>Quota exceeded — upgrade your plan</Text> : null}
        </View>

        {/* Stats */}
        <View style={s.statsRow}>
          <StatCard icon={FolderOpen} iconColor="#6366f1" label="Projects" value={projects.length} />
          <StatCard icon={MessageSquare} iconColor="#10b981" label="Chats" value={totalChats} />
          <StatCard icon={CreditCard} iconColor="#8b5cf6" label="Plan" value={tenant?.plan?.name || "—"} />
        </View>

        {/* New project CTA */}
        <TouchableOpacity style={s.cta} onPress={() => router.push("/(tabs)/projects")}>
          <View style={s.ctaLeft}>
            <View style={s.ctaIcon}><Plus color="#fff" size={20} /></View>
            <View>
              <Text style={s.ctaTitle}>New Project</Text>
              <Text style={s.ctaSub}>Start a new AI workspace</Text>
            </View>
          </View>
          <ArrowRight color="#fff" size={20} />
        </TouchableOpacity>

        {/* Recent projects */}
        <View style={s.section}>
          <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>Recent Projects</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/projects")}>
              <Text style={s.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          {projects.length === 0 ? (
            <View style={s.emptyCard}>
              <Text style={s.emptyText}>No projects yet</Text>
            </View>
          ) : (
            projects.slice(0, 5).map((project) => (
              <TouchableOpacity key={project.id} style={s.projectCard} onPress={() => router.push(`/project/${project.id}`)}>
                <View style={s.projectIcon}><FolderOpen color="#6366f1" size={18} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.projectName} numberOfLines={1}>{project.name}</Text>
                  <Text style={s.projectMeta}>{project.chats_count || 0} chats · {project.model || "llama3"}</Text>
                </View>
                <ArrowRight color="#475569" size={16} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Notice */}
        <View style={s.notice}>
          <TrendingUp color="#6366f1" size={18} />
          <Text style={s.noticeText}>Advanced analytics available at <Text style={{ color: "#818cf8" }}>ai.murad.bd</Text></Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0f172a" },
  header: { paddingTop: 56, paddingHorizontal: 16, paddingBottom: 16, backgroundColor: "#0f172a", borderBottomWidth: 1, borderBottomColor: "#1e293b", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerSub: { color: "#94a3b8", fontSize: 13 },
  headerName: { color: "#fff", fontSize: 20, fontWeight: "bold" },
  tenantName: { color: "#94a3b8", fontSize: 12 },
  planBadge: { backgroundColor: "#4f46e522", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, marginTop: 2 },
  planText: { color: "#818cf8", fontSize: 12, fontWeight: "600" },
  quotaBox: { margin: 16, backgroundColor: "#1e293b", borderRadius: 12, padding: 12 },
  quotaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  quotaText: { color: "#94a3b8", fontSize: 12, marginLeft: 4 },
  quotaPercent: { color: "#94a3b8", fontSize: 12, fontWeight: "600" },
  barBg: { height: 6, backgroundColor: "#334155", borderRadius: 999, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 999 },
  quotaOver: { color: "#f87171", fontSize: 12, marginTop: 4 },
  statsRow: { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: "#1e293b", borderRadius: 12, padding: 12, borderWidth: 1 },
  statIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statValue: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  statLabel: { color: "#94a3b8", fontSize: 11, marginTop: 2 },
  statSub: { color: "#64748b", fontSize: 10, marginTop: 1 },
  cta: { marginHorizontal: 16, backgroundColor: "#4f46e5", borderRadius: 16, padding: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  ctaLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  ctaIcon: { width: 40, height: 40, backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 12, alignItems: "center", justifyContent: "center" },
  ctaTitle: { color: "#fff", fontWeight: "600", fontSize: 15 },
  ctaSub: { color: "#c7d2fe", fontSize: 12 },
  section: { paddingHorizontal: 16 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { color: "#fff", fontWeight: "600", fontSize: 15 },
  seeAll: { color: "#818cf8", fontSize: 13 },
  emptyCard: { backgroundColor: "#1e293b", borderRadius: 12, padding: 20, alignItems: "center" },
  emptyText: { color: "#64748b", fontSize: 14 },
  projectCard: { backgroundColor: "#1e293b", borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8, borderWidth: 1, borderColor: "#334155" },
  projectIcon: { width: 36, height: 36, backgroundColor: "#4f46e522", borderRadius: 10, alignItems: "center", justifyContent: "center" },
  projectName: { color: "#fff", fontWeight: "500", fontSize: 14 },
  projectMeta: { color: "#64748b", fontSize: 12, marginTop: 1 },
  notice: { flexDirection: "row", alignItems: "center", gap: 10, margin: 16, backgroundColor: "#1e293b", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#4f46e533" },
  noticeText: { color: "#cbd5e1", fontSize: 13, flex: 1 },
});
