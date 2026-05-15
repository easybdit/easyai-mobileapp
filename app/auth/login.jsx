import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView, StyleSheet, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LogIn, Mail, Lock, AlertCircle, Wifi } from "../../lib/icons";
import useAuthStore from "../../store/authStore";

export default function LoginScreen() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const login   = useAuthStore((s) => s.login);

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [errors,   setErrors]   = useState({});
  const [loading,  setLoading]  = useState(false);
  const [apiError, setApiError] = useState("");
  const [errorType, setErrorType] = useState(""); // "credentials" | "network" | "server"

  const validate = () => {
    const e = {};
    if (!email.trim())         e.email    = "Email is required";
    else if (!email.includes("@")) e.email = "Enter a valid email";
    if (!password)             e.password = "Password is required";
    else if (password.length < 6) e.password = "Password too short";
    return e;
  };

  const handleLogin = async () => {
    setErrors({});
    setApiError("");
    setErrorType("");

    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }

    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      // _layout.jsx handles redirect
    } catch (err) {
      const status     = err.response?.status;
      const validation = err.response?.data?.errors;
      const msg        = err.response?.data?.message;

      if (validation) {
        setErrors(validation);
      } else if (status === 401 || status === 422) {
        setApiError("Incorrect email or password. Please try again.");
        setErrorType("credentials");
      } else if (status === 429) {
        setApiError("Too many attempts. Please wait a moment and try again.");
        setErrorType("server");
      } else if (status >= 500) {
        setApiError("Server error. Please try again in a few minutes.");
        setErrorType("server");
      } else if (!err.response) {
        // No response = network error
        setApiError("Cannot connect to server. Check your internet connection.");
        setErrorType("network");
      } else {
        setApiError(msg || "Login failed. Please try again.");
        setErrorType("server");
      }
    } finally {
      setLoading(false);
    }
  };

  const errorIcon = errorType === "network"
    ? <Wifi color="#f87171" size={16} />
    : <AlertCircle color="#f87171" size={16} />;

  const errorBg = errorType === "network"
    ? { backgroundColor: "#0c1a2e", borderColor: "#1e40af" }
    : { backgroundColor: "#1a0505", borderColor: "#7f1d1d" };

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={s.logoBox}>
          <View style={s.logoIcon}>
            <LogIn color="#fff" size={30} />
          </View>
          <Text style={s.title}>EasyAI</Text>
          <Text style={s.subtitle}>Sign in to your workspace</Text>
        </View>

        {/* Error banner */}
        {apiError ? (
          <View style={[s.errorBanner, errorBg]}>
            {errorIcon}
            <View style={{ flex: 1 }}>
              <Text style={s.errorMsg}>{apiError}</Text>
              {errorType === "network" && (
                <Text style={s.errorHint}>
                  Make sure you're connected to the internet
                </Text>
              )}
              {errorType === "credentials" && (
                <Text style={s.errorHint}>
                  Check your email and password are correct
                </Text>
              )}
            </View>
          </View>
        ) : null}

        {/* Email */}
        <View style={s.fieldWrap}>
          <Text style={s.label}>Email address</Text>
          <View style={[s.inputWrap, errors.email && s.inputError]}>
            <Mail color={errors.email ? "#ef4444" : "#334155"} size={18} />
            <TextInput
              style={s.input}
              placeholder="you@example.com"
              placeholderTextColor="#374151"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              value={email}
              onChangeText={(v) => { setEmail(v); setErrors((p) => ({ ...p, email: "" })); setApiError(""); }}
              returnKeyType="next"
            />
          </View>
          {errors.email ? <Text style={s.fieldError}>{errors.email}</Text> : null}
        </View>

        {/* Password */}
        <View style={s.fieldWrap}>
          <Text style={s.label}>Password</Text>
          <View style={[s.inputWrap, errors.password && s.inputError]}>
            <Lock color={errors.password ? "#ef4444" : "#334155"} size={18} />
            <TextInput
              style={s.input}
              placeholder="Your password"
              placeholderTextColor="#374151"
              secureTextEntry
              autoComplete="password"
              value={password}
              onChangeText={(v) => { setPassword(v); setErrors((p) => ({ ...p, password: "" })); setApiError(""); }}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
          </View>
          {errors.password ? <Text style={s.fieldError}>{errors.password}</Text> : null}
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <View style={s.btnContent}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={s.btnText}>Signing in...</Text>
            </View>
          ) : (
            <Text style={s.btnText}>Sign In</Text>
          )}
        </TouchableOpacity>

        {/* Register link */}
        <TouchableOpacity
          onPress={() => router.push("/auth/register")}
          style={s.linkBox}
          activeOpacity={0.7}
        >
          <Text style={s.linkText}>
            Don't have an account?{" "}
            <Text style={s.link}>Create one</Text>
          </Text>
        </TouchableOpacity>

        {/* Help text */}
        <Text style={s.helpText}>
          Having trouble? Visit{" "}
          <Text style={s.link}>ai.murad.bd</Text>
          {" "}from your browser
        </Text>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex:   { flex: 1, backgroundColor: "#0a0f1e" },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },

  logoBox:  { alignItems: "center", marginBottom: 36, marginTop: 20 },
  logoIcon: {
    width: 72, height: 72, backgroundColor: "#4f46e5",
    borderRadius: 22, alignItems: "center", justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#6366f1", shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 12,
  },
  title:    { color: "#fff", fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: "#475569", fontSize: 15, marginTop: 6 },

  errorBanner: {
    flexDirection: "row", alignItems: "flex-start", gap: 10,
    borderWidth: 1, borderRadius: 14,
    padding: 14, marginBottom: 20,
  },
  errorMsg:  { color: "#f87171", fontSize: 14, fontWeight: "500", lineHeight: 20 },
  errorHint: { color: "#9ca3af", fontSize: 12, marginTop: 3 },

  fieldWrap: { marginBottom: 16 },
  label:     { color: "#94a3b8", fontSize: 13, fontWeight: "600", marginBottom: 8 },
  inputWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#111827", borderRadius: 14,
    borderWidth: 1.5, borderColor: "#1f2937",
    paddingHorizontal: 16, paddingVertical: 14,
  },
  inputError: { borderColor: "#ef4444" },
  input:      { flex: 1, color: "#f1f5f9", fontSize: 15 },
  fieldError: { color: "#f87171", fontSize: 12, marginTop: 6, marginLeft: 2 },

  btn: {
    backgroundColor: "#4f46e5", borderRadius: 16,
    paddingVertical: 16, alignItems: "center",
    marginTop: 8,
    shadowColor: "#6366f1", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 8,
  },
  btnDisabled: { opacity: 0.7 },
  btnContent:  { flexDirection: "row", alignItems: "center", gap: 10 },
  btnText:     { color: "#fff", fontSize: 16, fontWeight: "700" },

  linkBox:  { marginTop: 24, alignItems: "center" },
  linkText: { color: "#64748b", fontSize: 14 },
  link:     { color: "#818cf8", fontWeight: "600" },

  helpText: { color: "#374151", fontSize: 12, textAlign: "center", marginTop: 16 },
});
