/**
 * config.js
 * Central config for API URLs and storage keys.
 *
 * LOCAL_IP: set to your PC's LAN IP when testing on physical device.
 * __DEV__ is automatically true in Expo dev mode, false in production builds.
 *
 * Android emulator: 10.0.2.2 maps to your PC localhost.
 * Physical device: use your PC's LAN IP (e.g. 192.168.1.100).
 */

const LOCAL_IP = "192.20.1.245"; // ← Change to your PC LAN IP

const API_BASE = "https://ai.murad.bd/api/v1";

export default {
  API_BASE,
  APP_NAME:  "EasyAI",
  TOKEN_KEY: "easyai_token",
  USER_KEY:  "easyai_user",
  POLL_INTERVAL: 3000, // ms — chat message polling interval
};
