import { useEffect, useRef, useState, useCallback, memo } from "react";
import {
  View, Text, FlatList, TouchableOpacity, RefreshControl,
  TextInput, ActivityIndicator, StyleSheet,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Bot, AlertCircle, Zap, Send, User, RefreshCw } from "../../../lib/icons";
import useProjectStore from "../../../store/projectStore";
import useAuthStore    from "../../../store/authStore";
import MarkdownText    from "../../../components/chat/MarkdownText";
import * as SecureStore from "expo-secure-store";
import config from "../../../constants/config";
import api from "../../../lib/api";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

const MessageBubble = memo(function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const time   = dayjs(message.created_at).fromNow();
  return (
    <View style={[s.row, isUser && s.rowUser]}>
      {!isUser && <View style={s.botAvatar}><Bot color="#fff" size={14} /></View>}
      <View style={{ maxWidth: "80%", flexShrink: 1, alignItems: isUser ? "flex-end" : "flex-start" }}>
        <View style={[s.bubble, isUser ? s.bubbleUser : s.bubbleBot]}>
          {isUser
            ? <Text style={s.userText}>{message.content}</Text>
            : <MarkdownText content={message.content} />
          }
        </View>
        <Text style={s.time}>{time}</Text>
      </View>
      {isUser && <View style={s.userAvatar}><User color="#fff" size={14} /></View>}
    </View>
  );
});

const StreamingBubble = memo(function StreamingBubble({ text }) {
  return (
    <View style={s.row}>
      <View style={[s.botAvatar, { backgroundColor: "#059669" }]}>
        <Bot color="#fff" size={14} />
      </View>
      <View style={{ maxWidth: "80%" }}>
        <View style={[s.bubble, s.bubbleBot, { borderColor: "#065f46" }]}>
          <Text style={{ color: "#e2e8f0", fontSize: 15, lineHeight: 22 }}>{text}</Text>
          <View style={s.cursor} />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4, paddingLeft: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#10b981" }} />
          <Text style={{ color: "#10b981", fontSize: 11, fontWeight: "600" }}>Generating...</Text>
        </View>
      </View>
    </View>
  );
});

function ThinkingBubble({ elapsed }) {
  const [frame, setFrame] = useState(0);
  const frames = ["⠋","⠙","⠹","⠸","⠼","⠴","⠦","⠧","⠇","⠏"];
  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 100);
    return () => clearInterval(t);
  }, []);
  const label =
    elapsed < 3  ? "Thinking..." :
    elapsed < 10 ? "Processing..." :
    elapsed < 20 ? `Working... ${elapsed}s` :
                   `Generating... ${elapsed}s`;
  return (
    <View style={s.row}>
      <View style={s.botAvatar}><Bot color="#fff" size={14} /></View>
      <View style={[s.bubble, s.bubbleBot, { paddingVertical: 14 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ color: "#6366f1", fontSize: 16 }}>{frames[frame]}</Text>
          <Text style={{ color: "#64748b", fontSize: 13 }}>{label}</Text>
        </View>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { projectId, chatId } = useLocalSearchParams();
  const router  = useRouter();
  const listRef = useRef(null);
  const insets  = useSafeAreaInsets();
  const [text, setText] = useState("");

  const [messages,     setMessages]     = useState([]);
  const [sending,      setSending]      = useState(false);
  const [waitingForAI, setWaitingForAI] = useState(false);
  const [streamText,   setStreamText]   = useState("");
  const [elapsed,      setElapsed]      = useState(0);
  const [error,        setError]        = useState(null);

  const xhrRef       = useRef(null);
  const pollRef      = useRef(null);
  const timerRef     = useRef(null);
  const streamingRef = useRef(false);
  const accRef       = useRef("");
  const processedRef = useRef(0);
  const doneFiredRef = useRef(false);

  const { projects, chats } = useProjectStore();
  const { quota }           = useAuthStore();

  const project  = projects.find((p) => p.id === Number(projectId));
  const chatList = chats[projectId] || [];
  const chat     = chatList.find((c) => c.id === Number(chatId));

  const base = `/projects/${projectId}/chats/${chatId}`;

  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`${base}/messages`);
      const msgs = res.data.data || [];
      console.log("[fetchMessages] got", msgs.length, "ids:", msgs.map(m => m.id).join(","));
      setMessages(msgs);
      setError(null);
    } catch (e) {
      console.log("[fetchMessages] ERROR:", e.message);
      setError("Failed to load messages");
    }
  }, [base]);

  const stopAll = useCallback(() => {
    console.log("[stopAll] called");
    if (xhrRef.current)  { try { xhrRef.current.abort(); } catch {} xhrRef.current = null; }
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (timerRef.current){ clearInterval(timerRef.current); timerRef.current = null; }
    streamingRef.current = false;
    processedRef.current = 0;
    doneFiredRef.current = false;
    accRef.current = "";
    setElapsed(0);
  }, []);

  const startTimer = useCallback(() => {
    setElapsed(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setElapsed((p) => p + 1), 1000);
  }, []);

  const startPolling = useCallback(() => {
    if (pollRef.current) return;
    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts++;
      if (attempts > 60) {
        stopAll();
        setWaitingForAI(false);
        setStreamText("");
        setError("AI took too long. Please retry.");
        return;
      }
      try {
        const res = await api.get(`${base}/messages/status`);
        if (res.data.has_response) {
          stopAll();
          setWaitingForAI(false);
          setStreamText("");
          await fetchMessages();
        }
      } catch {}
    }, config.POLL_INTERVAL);
  }, [base, fetchMessages, stopAll]);

  const parseChunk = useCallback((chunk) => {
    const lines = chunk.split("\n");
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const raw = line.slice(6).trim();
      if (!raw) continue;
      if (raw === "[DONE]") return "DONE";
      try {
        const parsed = JSON.parse(raw);
        const token = parsed.token ?? parsed.content ?? "";
        if (token) {
          accRef.current += token;
          setStreamText(accRef.current);
        }
        if (parsed.done === true) return "DONE";
      } catch {}
    }
    return null;
  }, []);

  const handleStreamDone = useCallback(() => {
    if (doneFiredRef.current) return;
    doneFiredRef.current = true;
    console.log("[handleStreamDone] fired");
    if (xhrRef.current)  { try { xhrRef.current.abort(); } catch {} xhrRef.current = null; }
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (timerRef.current){ clearInterval(timerRef.current); timerRef.current = null; }
    streamingRef.current = false;
    processedRef.current = 0;
    accRef.current = "";
    setElapsed(0);
    setTimeout(() => {
      console.log("[handleStreamDone] timeout fired - fetching messages");
      doneFiredRef.current = false;
      setWaitingForAI(false);
      setStreamText("");
      fetchMessages();
    }, 800);
  }, [fetchMessages]);

  const startStreaming = useCallback(async () => {
    console.log("[startStreaming] called, streamingRef:", streamingRef.current);
    if (streamingRef.current) return;
    streamingRef.current = true;
    processedRef.current = 0;
    doneFiredRef.current = false;
    accRef.current = "";

    const token = await SecureStore.getItemAsync(config.TOKEN_KEY);
    if (!token) { streamingRef.current = false; startPolling(); return; }

    const streamUrl = `${config.API_BASE}/projects/${projectId}/chats/${chatId}/stream`;
    console.log("[startStreaming] URL:", streamUrl);

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    xhr.open("GET", streamUrl, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("Accept", "text/event-stream");
    xhr.setRequestHeader("Cache-Control", "no-cache");

    xhr.onprogress = () => {
      const response = xhr.responseText;
      const newData = response.slice(processedRef.current);
      processedRef.current = response.length;
      if (!newData) return;
      const result = parseChunk(newData);
      if (result === "DONE") {
        console.log("[SSE] done received in onprogress");
        handleStreamDone();
      }
    };

    xhr.onload = () => {
      console.log("[SSE] onload fired");
      const response = xhr.responseText;
      const remaining = response.slice(processedRef.current);
      if (remaining) parseChunk(remaining);
      handleStreamDone();
    };

    xhr.onerror = () => {
      console.log("[SSE] onerror → polling");
      streamingRef.current = false;
      startPolling();
    };

    xhr.ontimeout = () => {
      console.log("[SSE] ontimeout → polling");
      streamingRef.current = false;
      startPolling();
    };

    xhr.timeout = 300000;
    xhr.send();
  }, [projectId, chatId, handleStreamDone, startPolling, parseChunk]);

  const send = useCallback(async (content) => {
    console.log("[send] called, sending:", sending, "content:", content);
    if (!content.trim() || sending) return;

    // NOTE: NOT calling stopAll() here to avoid state reset
    setSending(true);
    setError(null);
    setStreamText("");
    accRef.current = "";

    const tempMsg = {
      id:         `temp-${Date.now()}`,
      role:       "user",
      content,
      tokens:     0,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => {
      console.log("[send] setMessages prev:", prev.length, "adding temp");
      return [...prev, tempMsg];
    });

    try {
      await api.post(`${base}/messages`, { content });
      console.log("[send] POST success, starting stream");
      setSending(false);
      setWaitingForAI(true);
      startTimer();
      startStreaming();
    } catch (e) {
      console.log("[send] POST error:", e.message);
      setSending(false);
      setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
      setError(
        e.response?.status === 402
          ? "Token quota exceeded. Please upgrade your plan."
          : "Failed to send message. Please try again."
      );
    }
  }, [base, sending, startStreaming, startTimer]);

  useEffect(() => {
    console.log("[useEffect chatId] fetching messages for chatId:", chatId);
    fetchMessages();
    return () => {
      console.log("[useEffect chatId] cleanup");
      stopAll();
    };
  }, [chatId]);

  useEffect(() => {
    console.log("[useEffect messages.length]", messages.length);
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 150);
    }
  }, [messages.length]);

  useEffect(() => {
    if (streamText) listRef.current?.scrollToEnd({ animated: false });
  }, [streamText]);

  const handleSend = () => {
    const t = text.trim();
    console.log("[handleSend] waitingForAI:", waitingForAI, "sending:", sending, "text:", t);
    if (!t || sending || waitingForAI) return;
    send(t);
    setText("");
  };

  const chatClosed    = chat?.status === "closed";
  const quotaExceeded = quota?.exceeded || false;
  const used    = quota?.used  || 0;
  const total   = quota?.total || 1;
  const percent = Math.min((used / total) * 100, 100);
  const barColor = percent >= 90 ? "#ef4444" : percent >= 70 ? "#f59e0b" : "#10b981";
  const botPad  = Math.max(insets.bottom, 4);

  console.log("[render] messages:", messages.length, "waiting:", waitingForAI, "sending:", sending);

  return (
    <View style={s.flex}>
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 6 }}>
          <ArrowLeft color="#94a3b8" size={22} />
        </TouchableOpacity>
        <View style={[s.botIcon, waitingForAI && streamText && { backgroundColor: "#059669" }]}>
          <Bot color="#fff" size={16} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.chatTitle} numberOfLines={1}>{chat?.title || "New Chat"}</Text>
          <Text style={s.chatSub}>{project?.name} · {project?.model || "llama3"}</Text>
        </View>
        {waitingForAI && streamText ? (
          <View style={s.liveBadge}>
            <View style={s.liveDot} />
            <Text style={s.liveText}>Live</Text>
          </View>
        ) : (chat?.total_tokens || 0) > 0 ? (
          <View style={s.tokenBadge}>
            <Zap color="#6366f1" size={11} />
            <Text style={{ color: "#64748b", fontSize: 11 }}>{((chat.total_tokens) / 1000).toFixed(1)}K</Text>
          </View>
        ) : null}
      </View>

      <View style={s.quotaWrap}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Zap color={percent >= 90 ? "#ef4444" : "#6366f1"} size={11} />
            <Text style={[s.quotaText, percent >= 90 && { color: "#ef4444" }]}>
              {(used/1000).toFixed(0)}K / {(total/1000).toFixed(0)}K tokens
            </Text>
          </View>
          <Text style={[s.quotaText, percent >= 90 && { color: "#ef4444" }]}>{percent.toFixed(0)}%</Text>
        </View>
        <View style={s.barBg}>
          <View style={[s.barFill, { width: `${percent}%`, backgroundColor: barColor }]} />
        </View>
      </View>

      {error && (
        <View style={s.errorBanner}>
          <AlertCircle color="#ef4444" size={14} />
          <Text style={s.errorText} numberOfLines={2}>{error}</Text>
          <TouchableOpacity onPress={fetchMessages} style={s.retryBtn}>
            <RefreshCw color="#fff" size={12} />
            <Text style={{ color: "#fff", fontSize: 11, fontWeight: "600" }}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <FlatList
          ref={listRef}
          data={messages}
          extraData={messages}
          removeClippedSubviews={false}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => {
            console.log("[renderItem] id:", item.id, "role:", item.role);
            return <MessageBubble message={item} />;
          }}
          ListEmptyComponent={
            !waitingForAI ? (
              <View style={s.emptyBox}>
                <View style={s.emptyIcon}><Bot color="#6366f1" size={32} /></View>
                <Text style={s.emptyTitle}>Start a conversation</Text>
                <Text style={s.emptyMsg}>
                  Ask anything — EasyAI responds using{"\n"}
                  <Text style={{ color: "#818cf8", fontWeight: "600" }}>{project?.model || "llama3"}</Text>
                </Text>
              </View>
            ) : null
          }
          ListFooterComponent={
            waitingForAI
              ? streamText
                ? <StreamingBubble text={streamText} />
                : <ThinkingBubble elapsed={elapsed} />
              : null
          }
          contentContainerStyle={{ padding: 12, paddingBottom: 20 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={fetchMessages} tintColor="#6366f1" />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        />

        {chatClosed ? (
          <View style={[s.closedBar, { paddingBottom: botPad + 8 }]}>
            <AlertCircle color="#64748b" size={14} />
            <Text style={s.closedText}>This chat is closed</Text>
          </View>
        ) : quotaExceeded ? (
          <View style={[s.closedBar, { paddingBottom: botPad + 8, borderTopColor: "#7f1d1d33" }]}>
            <AlertCircle color="#ef4444" size={14} />
            <Text style={[s.closedText, { color: "#f87171" }]}>Quota exceeded — upgrade plan</Text>
          </View>
        ) : (
          <View style={[s.inputWrap, { paddingBottom: botPad }]}>
            <View style={s.inputBox}>
              <TextInput
                style={s.input}
                placeholder="Message EasyAI..."
                placeholderTextColor="#374151"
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
                style={[s.sendBtn,
                  text.trim() && !sending && !waitingForAI ? s.sendActive : s.sendDisabled
                ]}
              >
                {sending || waitingForAI
                  ? <ActivityIndicator color="#64748b" size="small" />
                  : <Send color={text.trim() ? "#fff" : "#475569"} size={18} />
                }
              </TouchableOpacity>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0a0f1e" },
  header: { paddingHorizontal: 14, paddingBottom: 12, backgroundColor: "#0a0f1e", borderBottomWidth: 1, borderBottomColor: "#1e293b", flexDirection: "row", alignItems: "center", gap: 10 },
  botIcon: { width: 36, height: 36, backgroundColor: "#4f46e5", borderRadius: 18, alignItems: "center", justifyContent: "center" },
  chatTitle: { color: "#f1f5f9", fontWeight: "700", fontSize: 14 },
  chatSub: { color: "#475569", fontSize: 12, marginTop: 1 },
  tokenBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#1a2332", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: "#2d3f55" },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#052e16", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: "#14532d" },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#22c55e" },
  liveText: { color: "#22c55e", fontSize: 11, fontWeight: "700" },
  quotaWrap: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: "#070d18" },
  quotaText: { color: "#374151", fontSize: 11 },
  barBg: { height: 2, backgroundColor: "#1e293b", borderRadius: 999, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 999 },
  errorBanner: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 12, marginTop: 6, marginBottom: 2, backgroundColor: "#1a0505", borderWidth: 1, borderColor: "#7f1d1d", borderRadius: 12, padding: 10 },
  errorText: { color: "#f87171", fontSize: 12, flex: 1 },
  retryBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#4f46e5", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  emptyBox: { flex: 1, alignItems: "center", paddingTop: 80 },
  emptyIcon: { width: 80, height: 80, backgroundColor: "#1a2332", borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 20, borderWidth: 1, borderColor: "#2d3f55" },
  emptyTitle: { color: "#fff", fontSize: 20, fontWeight: "700", marginBottom: 8 },
  emptyMsg: { color: "#475569", fontSize: 14, textAlign: "center", lineHeight: 22 },
  row: { flexDirection: "row", marginBottom: 16, alignItems: "flex-end" },
  rowUser: { justifyContent: "flex-end" },
  botAvatar: { width: 30, height: 30, backgroundColor: "#4f46e5", borderRadius: 15, alignItems: "center", justifyContent: "center", marginRight: 8, marginBottom: 4, flexShrink: 0 },
  userAvatar: { width: 30, height: 30, backgroundColor: "#1e293b", borderRadius: 15, alignItems: "center", justifyContent: "center", marginLeft: 8, marginBottom: 4, flexShrink: 0, borderWidth: 1, borderColor: "#334155" },
  bubble: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleUser: { backgroundColor: "#4338ca", borderBottomRightRadius: 4 },
  bubbleBot: { backgroundColor: "#111827", borderWidth: 1, borderColor: "#1f2937", borderBottomLeftRadius: 4 },
  userText: { color: "#fff", fontSize: 15, lineHeight: 23 },
  time: { color: "#374151", fontSize: 11, marginTop: 4, paddingHorizontal: 4 },
  cursor: { width: 8, height: 15, backgroundColor: "#10b981", borderRadius: 2, marginTop: 4 },
  inputWrap: { backgroundColor: "#070d18", borderTopWidth: 1, borderTopColor: "#1e293b", paddingHorizontal: 12, paddingTop: 8 },
  inputBox: { flexDirection: "row", alignItems: "flex-end", backgroundColor: "#111827", borderRadius: 26, borderWidth: 1, borderColor: "#1f2937", paddingHorizontal: 16, paddingVertical: 8, minHeight: 52 },
  input: { flex: 1, color: "#e2e8f0", fontSize: 15, lineHeight: 22, maxHeight: 130, paddingVertical: 4, paddingRight: 8 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginLeft: 6, alignSelf: "flex-end", marginBottom: 2 },
  sendActive: { backgroundColor: "#4f46e5" },
  sendDisabled: { backgroundColor: "transparent" },
  closedBar: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, paddingHorizontal: 16, backgroundColor: "#070d18", borderTopWidth: 1, borderTopColor: "#1e293b" },
  closedText: { color: "#475569", fontSize: 14 },
});