/**
 * hooks/useMessages.js
 * Custom hook for chat messages.
 *
 * Features:
 * - Fetches message history on mount
 * - Polls /messages/status every 3s while waiting for AI response
 * - send() dispatches message job → starts polling
 * - Returns: messages, sending, waitingForAI, send(), refresh()
 */
import { useState, useEffect, useRef, useCallback } from "react";
import api from "../lib/api";
import config from "../constants/config";

export default function useMessages(projectId, chatId) {
  const [messages,     setMessages]     = useState([]);
  const [sending,      setSending]      = useState(false);
  const [waitingForAI, setWaitingForAI] = useState(false);
  const [error,        setError]        = useState(null);
  const pollRef = useRef(null);

  const base = `/projects/${projectId}/chats/${chatId}`;

  // Fetch full message history
  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`${base}/messages`);
      setMessages(res.data.data || []);
    } catch (e) {
      setError("Failed to load messages");
    }
  }, [base]);

  // Poll for AI response after sending
  const startPolling = useCallback(() => {
    if (pollRef.current) return;
    pollRef.current = setInterval(async () => {
      try {
        const res = await api.get(`${base}/messages/status`);
        if (res.data.has_response) {
          stopPolling();
          setWaitingForAI(false);
          await fetchMessages();
        }
      } catch {}
    }, config.POLL_INTERVAL);
  }, [base, fetchMessages]);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  // Send a user message
  const send = useCallback(async (content) => {
    if (!content.trim() || sending) return;
    setSending(true);
    setError(null);

    // Optimistic UI: add user message immediately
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
      setError(
        e.response?.status === 402
          ? "Token quota exceeded. Please upgrade your plan."
          : "Failed to send message."
      );
    }
  }, [base, sending, startPolling]);

  useEffect(() => {
    fetchMessages();
    return () => stopPolling();
  }, [chatId]);

  return { messages, sending, waitingForAI, error, send, refresh: fetchMessages };
}
