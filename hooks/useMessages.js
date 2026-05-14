/**
 * hooks/useMessages.js
 * Messages with polling + 3 minute timeout.
 * Optimistic UI for instant user message display.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import api from "../lib/api";
import config from "../constants/config";

export default function useMessages(projectId, chatId) {
  const [messages,     setMessages]     = useState([]);
  const [sending,      setSending]      = useState(false);
  const [waitingForAI, setWaitingForAI] = useState(false);
  const [streamText,   setStreamText]   = useState("");
  const [error,        setError]        = useState(null);
  const pollRef    = useRef(null);
  const attemptsRef = useRef(0);

  const base = `/projects/${projectId}/chats/${chatId}`;

  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`${base}/messages`);
      setMessages(res.data.data || []);
      setError(null);
    } catch (e) {
      setError("Failed to load messages");
    }
  }, [base]);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    attemptsRef.current = 0;
  }, []);

  const startPolling = useCallback(() => {
    if (pollRef.current) return;
    attemptsRef.current = 0;

    pollRef.current = setInterval(async () => {
      attemptsRef.current += 1;

      // 3 minute timeout (60 attempts × 3s)
      if (attemptsRef.current > 60) {
        stopPolling();
        setWaitingForAI(false);
        setStreamText("");
        setError("AI took too long. Please retry your message.");
        return;
      }

      try {
        const res = await api.get(`${base}/messages/status`);
        if (res.data.has_response) {
          stopPolling();
          setWaitingForAI(false);
          setStreamText("");
          await fetchMessages();
        }
      } catch {}
    }, config.POLL_INTERVAL);
  }, [base, fetchMessages, stopPolling]);

  const send = useCallback(async (content) => {
    if (!content.trim() || sending) return;
    setSending(true);
    setError(null);
    setStreamText("");

    // Optimistic UI
    const tempMsg = {
      id:         `temp-${Date.now()}`,
      role:       "user",
      content,
      tokens:     0,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempMsg]);

    try {
      await api.post(`${base}/messages`, { content });
      setSending(false);
      setWaitingForAI(true);
      startPolling();
    } catch (e) {
      setSending(false);
      setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
      if (e.response?.status === 402) {
        setError("Token quota exceeded. Please upgrade your plan.");
      } else {
        setError("Failed to send message. Please try again.");
      }
    }
  }, [base, sending, startPolling]);

  const refresh = useCallback(async () => {
    setError(null);
    await fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    fetchMessages();
    return () => stopPolling();
  }, [chatId]);

  return {
    messages,
    sending,
    waitingForAI,
    streamText,
    error,
    send,
    refresh,
  };
}
