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
      console.log("[Auth] loadFromStorage token:", token ? "found" : "none");
      if (token && userRaw) {
        set({ token, user: JSON.parse(userRaw), isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (e) {
      console.log("[Auth] loadFromStorage error:", e.message);
      set({ isLoading: false });
    }
  },

  login: async (email, password) => {
    console.log("[Auth] login attempt:", email);
    const res = await api.post("/auth/login", { email, password });
    console.log("[Auth] login response status:", res.status);
    console.log("[Auth] login response data:", JSON.stringify(res.data));

    const data  = res.data?.data ?? res.data;
    const token = data?.token;
    const user  = data?.user;

    if (!token) throw new Error("No token received");

    try {
      await SecureStore.setItemAsync(config.TOKEN_KEY, String(token));
      await SecureStore.setItemAsync(config.USER_KEY, JSON.stringify(user));
      console.log("[Auth] SecureStore save successful");
    } catch (e) {
      console.log("[Auth] SecureStore error:", e.message);
    }

    set({ token: String(token), user });
    console.log("[Auth] State updated, login complete");
    return user;
  },

  register: async (name, email, password, password_confirmation) => {
    const res = await api.post("/auth/register", {
      name, email, password, password_confirmation,
    });
    const data  = res.data?.data ?? res.data;
    const token = data?.token;
    const user  = data?.user;
    if (!token) throw new Error("No token received");
    try {
      await SecureStore.setItemAsync(config.TOKEN_KEY, String(token));
      await SecureStore.setItemAsync(config.USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.log("[Auth] SecureStore error:", e.message);
    }
    set({ token: String(token), user });
    return user;
  },

  logout: async () => {
    console.log("[Auth] logout");
    // Clear state FIRST before API call
    set({ token: null, user: null, tenant: null, quota: null });
    try {
      await SecureStore.deleteItemAsync(config.TOKEN_KEY);
      await SecureStore.deleteItemAsync(config.USER_KEY);
    } catch {}
    try { await api.post("/auth/logout"); } catch {}
  },

  fetchTenant: async () => {
    // Always re-read token fresh from SecureStore
    let token = null;
    try {
      token = await SecureStore.getItemAsync(config.TOKEN_KEY);
    } catch {}

    if (!token) {
      console.log("[Auth] fetchTenant: no token, skipping");
      return;
    }

    try {
      const [tenantRes, usageRes] = await Promise.all([
        api.get("/tenant"),
        api.get("/tenant/usage"),
      ]);
      set({
        tenant: tenantRes.data.data,
        quota:  usageRes.data.data,
      });
      console.log("[Auth] fetchTenant: success");
    } catch (e) {
      // Never throw — just log silently
      console.log("[Auth] fetchTenant error:", e.response?.status, e.message);
    }
  },

  setQuota: (quota) => set({ quota }),
}));

export default useAuthStore;
