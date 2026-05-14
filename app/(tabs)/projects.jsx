import { useState, useEffect, useMemo, useCallback } from "react";
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, TextInput, Modal, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { FolderOpen, Plus, Search, X, MessageSquare, ArrowRight, Trash2, Bot } from "../../lib/icons";
import useProjectStore from "../../store/projectStore";

const MODELS = ["qwen2.5-coder:latest", "llama3", "qwen2:1.5b", "phi3:mini"];

export default function ProjectsScreen() {
  const router = useRouter();
  const { projects, loading, fetchProjects, createProject, deleteProject } = useProjectStore();
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", model: "qwen2.5-coder:latest" });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => { fetchProjects(); }, []);

  const filtered = useMemo(() =>
    projects.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())),
    [projects, search]
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProjects();
    setRefreshing(false);
  };

  const handleCreate = async () => {
    setFormErrors({});
    if (!form.name.trim()) { setFormErrors({ name: "Project name is required" }); return; }
    setCreating(true);
    try {
      const project = await createProject(form);
      setShowModal(false);
      setForm({ name: "", description: "", model: "qwen2.5-coder:latest" });
      router.push(`/project/${project.id}`);
    } catch (e) {
      const errs = e.response?.data?.errors;
      if (errs) setFormErrors(errs);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (project) => {
    Alert.alert("Delete Project", `Delete "${project.name}"? All chats will be deleted.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteProject(project.id) },
    ]);
  };

  return (
    <View style={s.flex}>
      <View style={s.header}>
        <Text style={s.title}>Projects</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => setShowModal(true)}>
          <Plus color="#fff" size={20} />
        </TouchableOpacity>
      </View>

      <View style={s.searchBox}>
        <Search color="#475569" size={16} />
        <TextInput style={s.searchInput} placeholder="Search projects..." placeholderTextColor="#475569" value={search} onChangeText={setSearch} />
        {search ? <TouchableOpacity onPress={() => setSearch("")}><X color="#475569" size={16} /></TouchableOpacity> : null}
      </View>

      {loading && projects.length === 0 ? (
        <View style={s.loadingBox}><ActivityIndicator color="#6366f1" size="large" /></View>
      ) : (
        <ScrollView style={s.flex} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
          {filtered.length === 0 ? (
            <View style={s.emptyBox}>
              <View style={s.emptyIcon}><FolderOpen color="#6366f1" size={32} /></View>
              <Text style={s.emptyTitle}>{search ? "No results" : "No projects yet"}</Text>
              <Text style={s.emptyMsg}>{search ? `No projects match "${search}"` : "Create your first AI project"}</Text>
              {!search && <TouchableOpacity style={s.emptyBtn} onPress={() => setShowModal(true)}><Text style={s.emptyBtnText}>New Project</Text></TouchableOpacity>}
            </View>
          ) : (
            filtered.map((project) => (
              <TouchableOpacity key={project.id} style={s.card} onPress={() => router.push(`/project/${project.id}`)}>
                <View style={s.cardLeft}>
                  <View style={s.cardIcon}><FolderOpen color="#6366f1" size={20} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.cardName} numberOfLines={1}>{project.name}</Text>
                    {project.description ? <Text style={s.cardDesc} numberOfLines={1}>{project.description}</Text> : null}
                    <View style={s.cardMeta}>
                      <MessageSquare color="#6366f1" size={12} />
                      <Text style={s.cardMetaText}>{project.chats_count || 0} chats</Text>
                      <Bot color="#10b981" size={12} />
                      <Text style={s.cardMetaText}>{project.model || "llama3"}</Text>
                    </View>
                  </View>
                </View>
                <View style={s.cardActions}>
                  <TouchableOpacity onPress={() => handleDelete(project)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Trash2 color="#ef4444" size={16} />
                  </TouchableOpacity>
                  <ArrowRight color="#475569" size={16} />
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      {/* Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <View style={s.modalOverlay}>
            <View style={s.modalBox}>
              <View style={s.modalHeader}>
                <Text style={s.modalTitle}>New Project</Text>
                <TouchableOpacity onPress={() => setShowModal(false)}><X color="#94a3b8" size={22} /></TouchableOpacity>
              </View>

              <Text style={s.label}>Project Name *</Text>
              <TextInput style={[s.input, formErrors.name && s.inputError]} placeholder="e.g. Study Assistant" placeholderTextColor="#64748b" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} />
              {formErrors.name ? <Text style={s.fieldError}>{formErrors.name}</Text> : null}

              <Text style={s.label}>Description</Text>
              <TextInput style={s.input} placeholder="What is this project for?" placeholderTextColor="#64748b" value={form.description} onChangeText={(v) => setForm((f) => ({ ...f, description: v }))} multiline numberOfLines={2} />

              <Text style={s.label}>AI Model</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {MODELS.map((m) => (
                  <TouchableOpacity key={m} onPress={() => setForm((f) => ({ ...f, model: m }))}
                    style={[s.modelChip, form.model === m && s.modelChipActive]}>
                    <Text style={[s.modelChipText, form.model === m && s.modelChipTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <TouchableOpacity style={[s.btn, creating && s.btnDisabled]} onPress={handleCreate} disabled={creating}>
                {creating ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Create Project</Text>}
              </TouchableOpacity>
              <TouchableOpacity style={s.ghostBtn} onPress={() => setShowModal(false)}>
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
  header: { paddingTop: 56, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: "#0f172a", borderBottomWidth: 1, borderBottomColor: "#1e293b", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { color: "#fff", fontSize: 22, fontWeight: "bold" },
  addBtn: { width: 36, height: 36, backgroundColor: "#4f46e5", borderRadius: 10, alignItems: "center", justifyContent: "center" },
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: "#1e293b", marginHorizontal: 16, marginVertical: 10, borderRadius: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: "#334155" },
  searchInput: { flex: 1, color: "#fff", paddingVertical: 10, paddingHorizontal: 8, fontSize: 14 },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyBox: { flex: 1, alignItems: "center", paddingTop: 60 },
  emptyIcon: { width: 72, height: 72, backgroundColor: "#1e293b", borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { color: "#fff", fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  emptyMsg: { color: "#94a3b8", fontSize: 14, marginBottom: 20 },
  emptyBtn: { backgroundColor: "#4f46e5", borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  emptyBtnText: { color: "#fff", fontWeight: "600" },
  card: { backgroundColor: "#1e293b", borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: "#334155", flexDirection: "row", alignItems: "center" },
  cardLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 12 },
  cardIcon: { width: 40, height: 40, backgroundColor: "#4f46e522", borderRadius: 10, alignItems: "center", justifyContent: "center" },
  cardName: { color: "#fff", fontWeight: "600", fontSize: 15 },
  cardDesc: { color: "#94a3b8", fontSize: 12, marginTop: 2 },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  cardMetaText: { color: "#64748b", fontSize: 12, marginRight: 6 },
  cardActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  modalBox: { backgroundColor: "#0f172a", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, borderTopWidth: 1, borderColor: "#334155" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  modalTitle: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  label: { color: "#94a3b8", fontSize: 13, fontWeight: "500", marginBottom: 4 },
  input: { backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: "#334155", marginBottom: 12 },
  inputError: { borderColor: "#ef4444" },
  fieldError: { color: "#f87171", fontSize: 12, marginBottom: 8 },
  modelChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: "#1e293b", borderWidth: 1, borderColor: "#334155", marginRight: 8 },
  modelChipActive: { backgroundColor: "#4f46e5", borderColor: "#6366f1" },
  modelChipText: { color: "#94a3b8", fontSize: 12 },
  modelChipTextActive: { color: "#fff" },
  btn: { backgroundColor: "#4f46e5", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  ghostBtn: { borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8, borderWidth: 1, borderColor: "#334155" },
  ghostBtnText: { color: "#94a3b8", fontSize: 15 },
});
