/**
 * config.js
 * API configuration.
 * Using production VPS URL directly.
 * Change API_BASE for local development if needed.
 */
const API_BASE = "https://ai.murad.bd/api/v1";

export default {
  API_BASE,
  APP_NAME:      "EasyAI",
  TOKEN_KEY:     "easyai_token",
  USER_KEY:      "easyai_user",
  POLL_INTERVAL: 3000,
};
