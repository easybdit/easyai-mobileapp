import { useState, useEffect, useRef, useCallback } from "react";
import * as SecureStore from "expo-secure-store";
import config from "../constants/config";
import api from "../lib/api";

export default function useMessages(projectId, chatId) {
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

  const base = `/projects/${projectId}/chats/${chatId}`;

  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`${base}/messages`);
      const msgs = res.data.data || [];
      console.log("[fetchMessages] got", msgs.length, "messages");
      setMessages(msgs);
      setError(null);
    } catch {
      setError("Failed to load messages");
    }
  }, [base]);

  const stopAll = useCallback(() => {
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

  // Fires exactly once per stream — guarded by doneFiredRef
  // Uses 800ms delay so DB write completes before fetchMessages
  const handleStreamDone = useCallback(() => {
    if (doneFiredRef.current) return;
    doneFiredRef.current = true;
    console.log("[Messages] handleStreamDone fired");

    // Stop intervals/timer but keep streamText visible during delay
    if (xhrRef.current)  { try { xhrRef.current.abort(); } catch {} xhrRef.current = null; }
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (timerRef.current){ clearInterval(timerRef.current); timerRef.current = null; }
    streamingRef.current = false;
    processedRef.current = 0;
    accRef.current = "";
    setElapsed(0);

    // Wait 800ms for Laravel to finish writing assistant message to DB
    setTimeout(() => {
      setWaitingForAI(false);
      setStreamText("");
      doneFiredRef.current = false;
      fetchMessages();
    }, 800);
  }, [fetchMessages]);

  const startStreaming = useCallback(async () => {
    if (streamingRef.current) return;
    streamingRef.current = true;
    processedRef.current = 0;
    doneFiredRef.current = false;
    accRef.current = "";

    const token = await SecureStore.getItemAsync(config.TOKEN_KEY);
    if (!token) { streamingRef.current = false; startPolling(); return; }

    const streamUrl = `${config.API_BASE}/projects/${projectId}/chats/${chatId}/stream`;
    console.log("[Messages] starting SSE stream:", streamUrl);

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
        console.log("[Messages] SSE done:true received");
        handleStreamDone();
      }
    };

    xhr.onload = () => {
      const response = xhr.responseText;
      const remaining = response.slice(processedRef.current);
      if (remaining) parseChunk(remaining);
      handleStreamDone(); // no-op if onprogress already fired
    };

    xhr.onerror = () => {
      console.log("[Messages] SSE XHR error → polling");
      streamingRef.current = false;
      startPolling();
    };

    xhr.ontimeout = () => {
      console.log("[Messages] SSE timeout → polling");
      streamingRef.current = false;
      startPolling();
    };

    xhr.timeout = 300000;
    xhr.send();
  }, [projectId, chatId, handleStreamDone, startPolling, parseChunk]);

  const send = useCallback(async (content) => {
    if (!content.trim() || sending) return;

    // Clean any previous stream
    stopAll();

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
    setMessages((prev) => [...prev, tempMsg]);
    console.log("[Messages] SEND called, content:", content);

    try {
      await api.post(`${base}/messages`, { content });
      setSending(false);
      setWaitingForAI(true);
      startTimer();
      startStreaming();
    } catch (e) {
      setSending(false);
      setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
      setError(
        e.response?.status === 402
          ? "Token quota exceeded. Please upgrade your plan."
          : "Failed to send message. Please try again."
      );
    }
  }, [base, sending, startStreaming, startTimer, stopAll]);

  const refresh = useCallback(async () => {
    setError(null);
    stopAll();
    setWaitingForAI(false);
    setStreamText("");
    await fetchMessages();
  }, [fetchMessages, stopAll]);

  useEffect(() => {
    fetchMessages();
    return () => stopAll();
  }, [chatId]);

  return { messages, sending, waitingForAI, streamText, elapsed, error, send, refresh };
}