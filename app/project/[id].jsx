import { useState, useEffect, useCallback } from "react";
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, Alert, Modal, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, MessageSquare, Plus, Trash2, Settings, Bot, Clock, ChevronRight, FolderOpen, X, CheckCircle, AlertCircle } from "../../lib/icons";
import useProjectStore from "../../store/projectStore";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

const MODELS = ["qwen2.5-coder:latest", "llama3", "qwen2:1.5b", "phi3:mini"];

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { projects, fetchChats, chats, createChat, deleteChat, updateProject } = useProjectStore();

  const project = projects.find((p) => p.id === Number(id));
  const chatList = chats[id] || [];

  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({ system_prompt: "", model: "qwen2.5-coder:latest" });

  useEffect(() => {
    if (project) setSettings({ system_prompt: project.system_prompt || "", model: project.model || "qwen2.5-coder:latest" });
  }, [project?.id]);

  const load = useCallback(async () => { if (id) await fetchChats(id); }, [id]);
  useEffect(() => { load(); }, [id]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const handleNewChat = async () => {
    setCreating(true);
    try {
      const chat = await createChat(id);
      router.push(`/chat/${id}/${chat.id}`);
    } catch { Alert.alert("Error", "Failed to create chat."); }
    finally { setCreating(false); }
  };

  const handleDeleteChat = (chat) => {
    Alert.alert("Delete Chat", `Delete "${chat.title || "this chat"}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteChat(id, chat.id) },
    ]);
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try { await updateProject(Number(id), settings); setShowSettings(false); }
    catch { Alert.alert("Error", "Failed to save settings."); }
    finally { setSaving(false); }
  };

  if (!project) return <View style={s.center}><ActivityIndicator color="#6366f1" /></View>;

  return (
    <View style={s.flex}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft color="#94a3b8" size={22} /></TouchableOpacity>
        <View style={s.headerIcon}><FolderOpen color="#6366f1" size={16} /></View>
        <Text style={s.headerTitle} numberOfLines={1}>{project.name}</Text>
        <TouchableOpacity onPress={() => setShowSettings(true)}><Settings color="#94a3b8" size={20} /></TouchableOpacity>
      </View>

      <View style={s.meta}>
        <Bot color="#10b981" size={13} /><Text style={s.metaText}>{project.model || "llama3"}</Text>
        <MessageSquare color="#6366f1" size={13} /><Text style={s.metaText}>{chatList.length} chats</Text>
      </View>

      <ScrollView style={s.flex} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />} contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
        {chatList.length === 0 ? (
          <View style={s.emptyBox}>
            <View style={s.emptyIcon}><MessageSquare color="#6366f1" size={28} /></View>
            <Text style={s.emptyTitle}>No chats yet</Text>
            <Text style={s.emptyMsg}>Start a conversation with EasyAI</Text>
            <TouchableOpacity style={s.emptyBtn} onPress={handleNewChat}>
              <Text style={s.emptyBtnText}>New Chat</Text>
            </TouchableOpacity>
          </View>
        ) : (
          chatList.map((chat) => (
            <TouchableOpacity key={chat.id} style={s.chatCard} onPress={() => router.push(`/chat/${id}/${chat.id}`)}>
              <View style={s.chatIcon}><MessageSquare color="#6366f1" size={16} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.chatTitle} numberOfLines={1}>{chat.title || "New Chat"}</Text>
                <View style={s.chatMeta}>
                  <Clock color="#475569" size={11} />
                  <Text style={s.chatTime}>{dayjs(chat.updated_at).fromNow()}</Text>
                  {chat.status === "open" ? <CheckCircle color="#10b981" size={11} /> : <AlertCircle color="#64748b" size={11} />}
                </View>
              </View>
              <TouchableOpacity onPress={() => handleDeleteChat(chat)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={{ marginRight: 8 }}>
                <Trash2 color="#ef4444" size={15} />
              </TouchableOpacity>
              <ChevronRight color="#475569" size={16} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={s.fab} onPress={handleNewChat} disabled={creating}>
        {creating ? <ActivityIndicator color="#fff" size="small" /> : <Plus color="#fff" size={20} />}
        <Text style={s.fabText}>New Chat</Text>
      </TouchableOpacity>

      {/* Settings Modal */}
      <Modal visible={showSettings} animationType="slide" transparent onRequestClose={() => setShowSettings(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={s.modalBox}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>Project Settings</Text>
                <TouchableOpacity onPress={() => setShowSettings(false)}><X color="#94a3b8" size={22} /></TouchableOpacity>
              </View>
              <Text style={s.label}>AI Model</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {MODELS.map((m) => (
                  <TouchableOpacity key={m} onPress={() => setSettings((s) => ({ ...s, model: m }))}
                    style={[s.chip, settings.model === m && s.chipActive]}>
                    <Text style={[s.chipText, settings.model === m && s.chipTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Text style={s.label}>System Prompt</Text>
              <TextInput style={s.textarea} placeholder="You are a helpful AI assistant..." placeholderTextColor="#64748b" value={settings.system_prompt} onChangeText={(v) => setSettings((p) => ({ ...p, system_prompt: v }))} multiline textAlignVertical="top" />
              <TouchableOpacity style={[s.btn, saving && s.btnDisabled]} onPress={handleSaveSettings} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Save Settings</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={s.ghostBtn} onPress={() => setShowSettings(false)}>
                <Text style={s.ghostBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0f172a" },
  center: { flex: 1, backgroundColor: "#0f172a", alignItems: "center", justifyContent: "center" },
  header: { paddingTop: 56, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: "#0f172a", borderBottomWidth: 1, borderBottomColor: "#1e293b", flexDirection: "row", alignItems: "center", gap: 10 },
  headerIcon: { width: 32, height: 32, backgroundColor: "#4f46e522", borderRadius: 8, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, color: "#fff", fontWeight: "bold", fontSize: 16 },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#1e293b" },
  metaText: { color: "#94a3b8", fontSize: 12, marginRight: 8 },
  emptyBox: { alignItems: "center", paddingTop: 60 },
  emptyIcon: { width: 64, height: 64, backgroundColor: "#1e293b", borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { color: "#fff", fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  emptyMsg: { color: "#94a3b8", fontSize: 14, marginBottom: 20 },
  emptyBtn: { backgroundColor: "#4f46e5", borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  emptyBtnText: { color: "#fff", fontWeight: "600" },
  chatCard: { backgroundColor: "#1e293b", borderRadius: 12, padding: 12, flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8, borderWidth: 1, borderColor: "#334155" },
  chatIcon: { width: 36, height: 36, backgroundColor: "#334155", borderRadius: 10, alignItems: "center", justifyContent: "center" },
  chatTitle: { color: "#fff", fontWeight: "500", fontSize: 14 },
  chatMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  chatTime: { color: "#64748b", fontSize: 12, marginRight: 4 },
  fab: { position: "absolute", bottom: 24, right: 16, backgroundColor: "#4f46e5", borderRadius: 16, paddingHorizontal: 20, paddingVertical: 14, flexDirection: "row", alignItems: "center", gap: 8, elevation: 8 },
  fabText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  modalBox: { backgroundColor: "#0f172a", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderTopWidth: 1, borderColor: "#334155" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  label: { color: "#94a3b8", fontSize: 13, fontWeight: "500", marginBottom: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: "#1e293b", borderWidth: 1, borderColor: "#334155", marginRight: 8 },
  chipActive: { backgroundColor: "#4f46e5", borderColor: "#6366f1" },
  chipText: { color: "#94a3b8", fontSize: 12 },
  chipTextActive: { color: "#fff" },
  textarea: { backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, borderWidth: 1, borderColor: "#334155", marginBottom: 16, minHeight: 100 },
  btn: { backgroundColor: "#4f46e5", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  ghostBtn: { borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8, borderWidth: 1, borderColor: "#334155" },
  ghostBtnText: { color: "#94a3b8", fontSize: 15 },
});
