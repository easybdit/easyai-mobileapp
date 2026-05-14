import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import config from "../constants/config";
import api from "../lib/api";

const useAuthStore = create((set, get) => ({
  token:     null,
  user:      null,
  tenant:    null,
  quota:     null,
  isLoading: true,

  loadFromStorage: async () => {
    try {
      const token   = await SecureStore.getItemAsync(config.TOKEN_KEY);
      const userRaw = await SecureStore.getItemAsync(config.USER_KEY);
      if (token && userRaw) {
        set({ token, user: JSON.parse(userRaw), isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch {
      set({ isLoading: false });
    }
  },

  login: async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    const { token, user } = res.data.data;
    // Save to SecureStore FIRST, then update state
    await SecureStore.setItemAsync(config.TOKEN_KEY, token);
    await SecureStore.setItemAsync(config.USER_KEY, JSON.stringify(user));
    set({ token, user });
    return user;
  },

  register: async (name, email, password, password_confirmation) => {
    const res = await api.post("/auth/register", {
      name, email, password, password_confirmation,
    });
    const { token, user } = res.data.data;
    await SecureStore.setItemAsync(config.TOKEN_KEY, token);
    await SecureStore.setItemAsync(config.USER_KEY, JSON.stringify(user));
    set({ token, user });
    return user;
  },

  logout: async () => {
    try { await api.post("/auth/logout"); } catch {}
    await SecureStore.deleteItemAsync(config.TOKEN_KEY);
    await SecureStore.deleteItemAsync(config.USER_KEY);
    set({ token: null, user: null, tenant: null, quota: null });
  },

  fetchTenant: async () => {
    // Wait for token to be available
    const token = await SecureStore.getItemAsync(config.TOKEN_KEY);
    if (!token) return;
    try {
      const [tenantRes, usageRes] = await Promise.all([
        api.get("/tenant"),
        api.get("/tenant/usage"),
      ]);
      set({
        tenant: tenantRes.data.data,
        quota:  usageRes.data.data,
      });
    } catch (e) {
      // Silently fail — not critical
      console.log("fetchTenant error:", e.message);
    }
  },

  setQuota: (quota) => set({ quota }),
}));

export default useAuthStore;