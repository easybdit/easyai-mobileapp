/**
 * app/chat/[projectId]/[chatId].jsx
 * Full chat screen with:
 * - Markdown rendering for AI responses
 * - Real-time polling for responses
 * - Safe area insets (input above nav bar)
 * - KeyboardAvoidingView
 * - Streaming text display
 */
import { useEffect, useRef, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity, RefreshControl,
  TextInput, ActivityIndicator, StyleSheet,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Bot, AlertCircle, Zap, Send, User, RefreshCw } from "../../../lib/icons";
import useProjectStore from "../../../store/projectStore";
import useAuthStore from "../../../store/authStore";
import useMessages from "../../../hooks/useMessages";
import MarkdownText from "../../../components/chat/MarkdownText";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const time   = dayjs(message.created_at).fromNow();

  return (
    <View style={[s.bubbleRow, isUser && s.bubbleRowUser]}>
      {!isUser && (
        <View style={s.botAvatar}>
          <Bot color="#fff" size={14} />
        </View>
      )}
      <View style={{ maxWidth: "82%", alignItems: isUser ? "flex-end" : "flex-start" }}>
        <View style={[s.bubble, isUser ? s.bubbleUser : s.bubbleBot]}>
          {isUser ? (
            <Text style={s.userText}>{message.content}</Text>
          ) : (
            <MarkdownText content={message.content} />
          )}
        </View>
        <Text style={s.bubbleTime}>{time}</Text>
      </View>
      {isUser && (
        <View style={s.userAvatar}>
          <User color="#fff" size={14} />
        </View>
      )}
    </View>
  );
}

function StreamingBubble({ text }) {
  return (
    <View style={s.bubbleRow}>
      <View style={s.botAvatar}><Bot color="#fff" size={14} /></View>
      <View style={[s.bubble, s.bubbleBot, { maxWidth: "82%" }]}>
        <MarkdownText content={text} />
        <View style={s.streamCursor} />
      </View>
    </View>
  );
}

function TypingIndicator() {
  return (
    <View style={s.bubbleRow}>
      <View style={s.botAvatar}><Bot color="#fff" size={14} /></View>
      <View style={[s.bubble, s.bubbleBot, s.typingBubble]}>
        <Text style={s.typingDots}>• • •</Text>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { projectId, chatId } = useLocalSearchParams();
  const router   = useRouter();
  const listRef  = useRef(null);
  const insets   = useSafeAreaInsets();
  const [text, setText] = useState("");

  const { projects, chats } = useProjectStore();
  const { quota }           = useAuthStore();

  const project  = projects.find((p) => p.id === Number(projectId));
  const chatList = chats[projectId] || [];
  const chat     = chatList.find((c) => c.id === Number(chatId));

  const {
    messages, sending, waitingForAI, streamText,
    error, send, refresh,
  } = useMessages(projectId, chatId);

  useEffect(() => {
    if (messages.length > 0 || waitingForAI) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 150);
    }
  }, [messages.length, waitingForAI, streamText]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || sending || waitingForAI) return;
    send(trimmed);
    setText("");
  };

  const chatClosed    = chat?.status === "closed";
  const quotaExceeded = quota?.exceeded || false;
  const used    = quota?.used || 0;
  const total   = quota?.total || 1;
  const percent = Math.min((used / total) * 100, 100);
  const barColor = percent >= 90 ? "#ef4444" : percent >= 70 ? "#f59e0b" : "#10b981";

  const renderFooter = () => {
    if (!waitingForAI) return null;
    if (streamText) return <StreamingBubble text={streamText} />;
    return <TypingIndicator />;
  };

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {/* Header */}
      <View style={[s.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 4 }}>
          <ArrowLeft color="#94a3b8" size={22} />
        </TouchableOpacity>
        <View style={s.botIconWrap}><Bot color="#fff" size={16} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.chatTitle} numberOfLines={1}>
            {chat?.title || "New Chat"}
          </Text>
          <Text style={s.chatSub}>
            {project?.name} · {project?.model || "llama3"}
          </Text>
        </View>
        {(chat?.total_tokens || 0) > 0 && (
          <View style={s.tokenBadge}>
            <Zap color="#6366f1" size={11} />
            <Text style={s.tokenText}>
              {((chat?.total_tokens || 0) / 1000).toFixed(1)}K
            </Text>
          </View>
        )}
      </View>

      {/* Quota bar */}
      <View style={s.quotaBox}>
        <View style={s.quotaRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Zap color={percent >= 90 ? "#ef4444" : "#6366f1"} size={12} />
            <Text style={s.quotaText}>
              {(used / 1000).toFixed(0)}K / {(total / 1000).toFixed(0)}K tokens
            </Text>
          </View>
          <Text style={[s.quotaPercent, percent >= 90 && { color: "#ef4444" }]}>
            {percent.toFixed(0)}%
          </Text>
        </View>
        <View style={s.barBg}>
          <View style={[s.barFill, { width: `${percent}%`, backgroundColor: barColor }]} />
        </View>
      </View>

      {/* Error banner */}
      {error && (
        <View style={s.errorBanner}>
          <AlertCircle color="#ef4444" size={15} />
          <Text style={s.errorText} numberOfLines={2}>{error}</Text>
          <TouchableOpacity onPress={refresh} style={s.retryBtn}>
            <RefreshCw color="#fff" size={13} />
            <Text style={s.retryText}>Retry</Text>
          </TouchableOpacity>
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
            <View style={s.emptyIcon}>
              <Bot color="#6366f1" size={32} />
            </View>
            <Text style={s.emptyTitle}>Start a conversation</Text>
            <Text style={s.emptyMsg}>
              Ask anything — EasyAI will respond using{"\n"}
              <Text style={{ color: "#818cf8" }}>{project?.model || "llama3"}</Text>
            </Text>
          </View>
        }
        ListFooterComponent={renderFooter}
        contentContainerStyle={{ padding: 12, flexGrow: 1, paddingBottom: 8 }}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={refresh} tintColor="#6366f1" />
        }
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: false })
        }
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />

      {/* Input area */}
      {chatClosed ? (
        <View style={[s.closedBar, { paddingBottom: insets.bottom + 8 }]}>
          <AlertCircle color="#94a3b8" size={15} />
          <Text style={s.closedText}>This chat is closed</Text>
        </View>
      ) : quotaExceeded ? (
        <View style={[s.closedBar, s.quotaBar, { paddingBottom: insets.bottom + 8 }]}>
          <AlertCircle color="#ef4444" size={15} />
          <Text style={[s.closedText, { color: "#f87171" }]}>
            Token quota exceeded — upgrade plan
          </Text>
        </View>
      ) : (
        <View style={[s.inputWrapper, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          <View style={s.inputRow}>
            <TextInput
              style={s.input}
              placeholder="Message EasyAI..."
              placeholderTextColor="#475569"
              value={text}
              onChangeText={setText}
              multiline
              maxLength={4000}
              blurOnSubmit={false}
              scrollEnabled
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!text.trim() || sending || waitingForAI}
              style={[
                s.sendBtn,
                text.trim() && !sending && !waitingForAI
                  ? s.sendBtnActive
                  : s.sendBtnDisabled,
              ]}
            >
              {sending || waitingForAI ? (
                <ActivityIndicator color="#94a3b8" size="small" />
              ) : (
                <Send color={text.trim() ? "#fff" : "#64748b"} size={18} />
              )}
            </TouchableOpacity>
          </View>
          {text.length > 3500 && (
            <Text style={s.charCount}>{text.length}/4000</Text>
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0f172a" },

  // Header
  header: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: "#0f172a",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  botIconWrap: {
    width: 34, height: 34,
    backgroundColor: "#4f46e5",
    borderRadius: 17,
    alignItems: "center", justifyContent: "center",
  },
  chatTitle: { color: "#fff", fontWeight: "700", fontSize: 14 },
  chatSub:   { color: "#64748b", fontSize: 12, marginTop: 1 },
  tokenBadge: {
    flexDirection: "row", alignItems: "center", gap: 3,
    backgroundColor: "#1e293b",
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 8, borderWidth: 1, borderColor: "#334155",
  },
  tokenText: { color: "#94a3b8", fontSize: 11 },

  // Quota
  quotaBox: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: "#0a0f1e" },
  quotaRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  quotaText:    { color: "#64748b", fontSize: 11, marginLeft: 4 },
  quotaPercent: { color: "#64748b", fontSize: 11, fontWeight: "600" },
  barBg:   { height: 2, backgroundColor: "#1e293b", borderRadius: 999, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 999 },

  // Error
  errorBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: 12, marginTop: 6, marginBottom: 2,
    backgroundColor: "#1a0505",
    borderWidth: 1, borderColor: "#7f1d1d",
    borderRadius: 12, padding: 12,
  },
  errorText:  { color: "#f87171", fontSize: 13, flex: 1 },
  retryBtn:   { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#4f46e5", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  retryText:  { color: "#fff", fontSize: 12, fontWeight: "600" },

  // Empty state
  emptyBox:  { flex: 1, alignItems: "center", paddingTop: 80 },
  emptyIcon: {
    width: 72, height: 72,
    backgroundColor: "#1e293b",
    borderRadius: 36,
    alignItems: "center", justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1, borderColor: "#334155",
  },
  emptyTitle: { color: "#fff", fontSize: 20, fontWeight: "700", marginBottom: 8 },
  emptyMsg:   { color: "#64748b", fontSize: 14, textAlign: "center", lineHeight: 22 },

  // Messages
  bubbleRow:     { flexDirection: "row", marginBottom: 14, alignItems: "flex-end" },
  bubbleRowUser: { justifyContent: "flex-end" },
  botAvatar: {
    width: 30, height: 30,
    backgroundColor: "#4f46e5",
    borderRadius: 15,
    alignItems: "center", justifyContent: "center",
    marginRight: 8, marginBottom: 4,
    flexShrink: 0,
  },
  userAvatar: {
    width: 30, height: 30,
    backgroundColor: "#334155",
    borderRadius: 15,
    alignItems: "center", justifyContent: "center",
    marginLeft: 8, marginBottom: 4,
    flexShrink: 0,
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleUser: {
    backgroundColor: "#4f46e5",
    borderBottomRightRadius: 4,
  },
  bubbleBot: {
    backgroundColor: "#1a2332",
    borderWidth: 1,
    borderColor: "#2d3f55",
    borderBottomLeftRadius: 4,
  },
  userText:  { color: "#fff", fontSize: 15, lineHeight: 22 },
  bubbleTime: { color: "#475569", fontSize: 11, marginTop: 4, paddingHorizontal: 4 },

  // Streaming
  streamCursor: {
    width: 8, height: 15,
    backgroundColor: "#6366f1",
    borderRadius: 2,
    marginTop: 4,
    opacity: 0.8,
  },

  // Typing
  typingBubble:  { paddingVertical: 14, paddingHorizontal: 18 },
  typingDots:    { color: "#6366f1", fontSize: 16, letterSpacing: 4 },

  // Input
  inputWrapper: {
    backgroundColor: "#0a0f1e",
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: "#1a2332",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "#2d3f55",
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 50,
  },
  input: {
    flex: 1,
    color: "#e2e8f0",
    fontSize: 15,
    lineHeight: 22,
    maxHeight: 120,
    paddingVertical: 4,
    paddingRight: 8,
  },
  sendBtn: {
    width: 38, height: 38,
    borderRadius: 19,
    alignItems: "center", justifyContent: "center",
    marginLeft: 6,
    alignSelf: "flex-end",
    marginBottom: 2,
  },
  sendBtnActive:   { backgroundColor: "#4f46e5" },
  sendBtnDisabled: { backgroundColor: "transparent" },
  charCount: { color: "#f59e0b", fontSize: 11, textAlign: "right", marginTop: 4, paddingRight: 4 },

  // Closed/quota
  closedBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 16, paddingHorizontal: 16,
    backgroundColor: "#0a0f1e",
    borderTopWidth: 1, borderTopColor: "#1e293b",
  },
  quotaBar:   { borderTopColor: "#7f1d1d" },
  closedText: { color: "#64748b", fontSize: 14 },
});
