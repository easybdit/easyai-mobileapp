import axios from "axios";
import * as SecureStore from "expo-secure-store";
import config from "../constants/config";

const api = axios.create({
  baseURL: config.API_BASE,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept:         "application/json",
  },
});

// Read token fresh from SecureStore before every request
api.interceptors.request.use(async (req) => {
  try {
    const token = await SecureStore.getItemAsync(config.TOKEN_KEY);
    if (token) req.headers.Authorization = `Bearer ${token}`;
  } catch {}
  return req;
});

// On 401 — clear stored credentials
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      await SecureStore.deleteItemAsync(config.TOKEN_KEY);
      await SecureStore.deleteItemAsync(config.USER_KEY);
    }
    return Promise.reject(err);
  }
);

export default api;
