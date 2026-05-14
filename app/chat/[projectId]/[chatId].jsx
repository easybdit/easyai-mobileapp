import { useEffect, useRef, useCallback, useState } from "react";
import { View, Text, FlatList, TouchableOpacity, RefreshControl, TextInput, ActivityIndicator, StyleSheet, Keyboard } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Bot, AlertCircle, Zap, Send, User } from "../../../lib/icons";
import useProjectStore from "../../../store/projectStore";
import useAuthStore from "../../../store/authStore";
import useMessages from "../../../hooks/useMessages";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const time = dayjs(message.created_at).fromNow();
  return (
    <View style={[s.bubbleRow, isUser && s.bubbleRowUser]}>
      {!isUser && <View style={s.botAvatar}><Bot color="#fff" size={14} /></View>}
      <View style={{ maxWidth: "80%", alignItems: isUser ? "flex-end" : "flex-start" }}>
        <View style={[s.bubble, isUser ? s.bubbleUser : s.bubbleBot]}>
          <Text style={s.bubbleText}>{message.content}</Text>
        </View>
        <Text style={s.bubbleTime}>{time}</Text>
      </View>
      {isUser && <View style={s.userAvatar}><User color="#fff" size={14} /></View>}
    </View>
  );
}

function TypingIndicator() {
  return (
    <View style={s.bubbleRow}>
      <View style={s.botAvatar}><Bot color="#fff" size={14} /></View>
      <View style={[s.bubble, s.bubbleBot, { paddingVertical: 16 }]}>
        <Text style={{ color: "#94a3b8", fontSize: 18, letterSpacing: 4 }}>•••</Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { projectId, chatId } = useLocalSearchParams();
  const router = useRouter();
  const listRef = useRef(null);
  const [text, setText] = useState("");

  const { projects, chats } = useProjectStore();
  const { quota } = useAuthStore();

  const project = projects.find((p) => p.id === Number(projectId));
  const chatList = chats[projectId] || [];
  const chat = chatList.find((c) => c.id === Number(chatId));

  const { messages, sending, waitingForAI, error, send, refresh } = useMessages(projectId, chatId);

  useEffect(() => {
    if (messages.length > 0) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages.length, waitingForAI]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || sending || waitingForAI) return;
    send(trimmed);
    setText("");
    Keyboard.dismiss();
  };

  const chatClosed = chat?.status === "closed";
  const quotaExceeded = quota?.exceeded || false;
  const used = quota?.used || 0;
  const total = quota?.total || 1;
  const percent = Math.min((used / total) * 100, 100);
  const barColor = percent >= 90 ? "#ef4444" : percent >= 70 ? "#f59e0b" : "#10b981";

  return (
    <View style={s.flex}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft color="#94a3b8" size={22} /></TouchableOpacity>
        <View style={s.botIcon}><Bot color="#fff" size={16} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.chatTitle} numberOfLines={1}>{chat?.title || "New Chat"}</Text>
          <Text style={s.chatSub}>{project?.name} · {project?.model || "llama3"}</Text>
        </View>
        {(chat?.total_tokens || 0) > 0 && (
          <View style={s.tokenBadge}>
            <Zap color="#6366f1" size={11} />
            <Text style={s.tokenText}>{((chat?.total_tokens || 0) / 1000).toFixed(1)}K</Text>
          </View>
        )}
      </View>

      {/* Quota bar */}
      <View style={s.quotaBox}>
        <View style={s.quotaRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Zap color="#6366f1" size={12} />
            <Text style={s.quotaText}>{(used / 1000).toFixed(0)}K / {(total / 1000).toFixed(0)}K</Text>
          </View>
          <Text style={s.quotaPercent}>{percent.toFixed(0)}%</Text>
        </View>
        <View style={s.barBg}><View style={[s.barFill, { width: `${percent}%`, backgroundColor: barColor }]} /></View>
      </View>

      {/* Error */}
      {error && (
        <View style={s.errorBanner}>
          <AlertCircle color="#ef4444" size={15} />
          <Text style={s.errorText}>{error}</Text>
        </View>
      )}

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <MessageBubble message={item} />}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <View style={s.emptyIcon}><Bot color="#6366f1" size={28} /></View>
            <Text style={s.emptyTitle}>Start a conversation</Text>
            <Text style={s.emptyMsg}>Ask anything — EasyAI will respond</Text>
          </View>
        }
        ListFooterComponent={waitingForAI ? <TypingIndicator /> : null}
        contentContainerStyle={{ padding: 12, flexGrow: 1, paddingBottom: 8 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor="#6366f1" />}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        showsVerticalScrollIndicator={false}
      />

      {/* Input */}
      {chatClosed ? (
        <View style={s.closedBar}>
          <AlertCircle color="#94a3b8" size={15} />
          <Text style={s.closedText}>This chat is closed</Text>
        </View>
      ) : quotaExceeded ? (
        <View style={[s.closedBar, { backgroundColor: "#1a0a0a", borderTopColor: "#7f1d1d" }]}>
          <AlertCircle color="#ef4444" size={15} />
          <Text style={[s.closedText, { color: "#f87171" }]}>Quota exceeded — upgrade plan</Text>
        </View>
      ) : (
        <View style={s.inputBar}>
          <View style={s.inputBox}>
            <TextInput
              style={s.input}
              placeholder="Message EasyAI..."
              placeholderTextColor="#475569"
              value={text}
              onChangeText={setText}
              multiline
              maxLength={4000}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!text.trim() || sending || waitingForAI}
              style={[s.sendBtn, text.trim() && !sending && !waitingForAI ? s.sendBtnActive : s.sendBtnDisabled]}
            >
              {sending || waitingForAI
                ? <ActivityIndicator color="#94a3b8" size="small" />
                : <Send color={text.trim() ? "#fff" : "#64748b"} size={18} />
              }
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0f172a" },
  header: { paddingTop: 56, paddingHorizontal: 16, paddingBottom: 12, backgroundColor: "#0f172a", borderBottomWidth: 1, borderBottomColor: "#1e293b", flexDirection: "row", alignItems: "center", gap: 10 },
  botIcon: { width: 32, height: 32, backgroundColor: "#4f46e5", borderRadius: 16, alignItems: "center", justifyContent: "center" },
  chatTitle: { color: "#fff", fontWeight: "600", fontSize: 14 },
  chatSub: { color: "#64748b", fontSize: 12 },
  tokenBadge: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#1e293b", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  tokenText: { color: "#94a3b8", fontSize: 12 },
  quotaBox: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: "#0f172a" },
  quotaRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  quotaText: { color: "#64748b", fontSize: 11 },
  quotaPercent: { color: "#64748b", fontSize: 11 },
  barBg: { height: 3, backgroundColor: "#1e293b", borderRadius: 999, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 999 },
  errorBanner: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 12, marginBottom: 4, backgroundColor: "#1a0505", borderWidth: 1, borderColor: "#7f1d1d", borderRadius: 10, padding: 10 },
  errorText: { color: "#f87171", fontSize: 13, flex: 1 },
  emptyBox: { flex: 1, alignItems: "center", paddingTop: 60 },
  emptyIcon: { width: 64, height: 64, backgroundColor: "#1e293b", borderRadius: 32, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  emptyTitle: { color: "#fff", fontSize: 18, fontWeight: "600", marginBottom: 6 },
  emptyMsg: { color: "#64748b", fontSize: 14, textAlign: "center", paddingHorizontal: 32 },
  bubbleRow: { flexDirection: "row", marginBottom: 12, alignItems: "flex-end" },
  bubbleRowUser: { justifyContent: "flex-end" },
  botAvatar: { width: 28, height: 28, backgroundColor: "#4f46e5", borderRadius: 14, alignItems: "center", justifyContent: "center", marginRight: 8, marginBottom: 4 },
  userAvatar: { width: 28, height: 28, backgroundColor: "#334155", borderRadius: 14, alignItems: "center", justifyContent: "center", marginLeft: 8, marginBottom: 4 },
  bubble: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, maxWidth: "100%" },
  bubbleUser: { backgroundColor: "#4f46e5", borderBottomRightRadius: 4 },
  bubbleBot: { backgroundColor: "#1e293b", borderWidth: 1, borderColor: "#334155", borderBottomLeftRadius: 4 },
  bubbleText: { color: "#e2e8f0", fontSize: 15, lineHeight: 22 },
  bubbleTime: { color: "#475569", fontSize: 11, marginTop: 3, paddingHorizontal: 4 },
  inputBar: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#0f172a", borderTopWidth: 1, borderTopColor: "#1e293b" },
  inputBox: { flexDirection: "row", alignItems: "flex-end", backgroundColor: "#1e293b", borderRadius: 20, borderWidth: 1, borderColor: "#334155", paddingHorizontal: 14, paddingVertical: 6 },
  input: { flex: 1, color: "#fff", fontSize: 15, lineHeight: 20, maxHeight: 100, paddingVertical: 4 },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", marginLeft: 8 },
  sendBtnActive: { backgroundColor: "#4f46e5" },
  sendBtnDisabled: { backgroundColor: "#1e293b" },
  closedBar: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, backgroundColor: "#0f172a", borderTopWidth: 1, borderTopColor: "#1e293b" },
  closedText: { color: "#64748b", fontSize: 14 },
});
