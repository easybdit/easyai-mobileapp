import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { LogIn } from "../../lib/icons";
import useAuthStore from "../../store/authStore";

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const handleLogin = async () => {
    setErrors({});
    setApiError("");
    const e = {};
    if (!email.trim()) e.email = "Email is required";
    if (!password.trim()) e.password = "Password is required";
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      const validation = err.response?.data?.errors;
      const msg = err.response?.data?.message;
      if (validation) setErrors(validation);
      else setApiError(msg || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={s.flex}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.container}>

          <View style={s.logoBox}>
            <View style={s.logoIcon}>
              <LogIn color="#fff" size={32} />
            </View>
            <Text style={s.title}>EasyAI</Text>
            <Text style={s.subtitle}>Sign in to your workspace</Text>
          </View>

          {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

          <Text style={s.label}>Email</Text>
          <TextInput
            style={[s.input, errors.email && s.inputError]}
            placeholder="you@example.com" placeholderTextColor="#64748b"
            keyboardType="email-address" autoCapitalize="none"
            value={email} onChangeText={setEmail}
          />
          {errors.email ? <Text style={s.fieldError}>{errors.email}</Text> : null}

          <Text style={s.label}>Password</Text>
          <TextInput
            style={[s.input, errors.password && s.inputError]}
            placeholder="••••••••" placeholderTextColor="#64748b"
            secureTextEntry value={password} onChangeText={setPassword}
          />
          {errors.password ? <Text style={s.fieldError}>{errors.password}</Text> : null}

          <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Sign In</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/auth/register")} style={s.linkBox}>
            <Text style={s.linkText}>Don't have an account? <Text style={s.link}>Register</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#0f172a" },
  scroll: { flexGrow: 1 },
  container: { flex: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 48 },
  logoBox: { alignItems: "center", marginBottom: 40 },
  logoIcon: { width: 64, height: 64, backgroundColor: "#4f46e5", borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  title: { color: "#fff", fontSize: 28, fontWeight: "bold" },
  subtitle: { color: "#94a3b8", fontSize: 15, marginTop: 4 },
  errorBox: { backgroundColor: "rgba(239,68,68,0.15)", borderWidth: 1, borderColor: "#ef4444", borderRadius: 12, padding: 12, marginBottom: 16 },
  errorText: { color: "#f87171", fontSize: 14 },
  label: { color: "#94a3b8", fontSize: 13, fontWeight: "500", marginBottom: 4 },
  input: { backgroundColor: "#1e293b", color: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: "#334155", marginBottom: 4 },
  inputError: { borderColor: "#ef4444" },
  fieldError: { color: "#f87171", fontSize: 12, marginBottom: 8 },
  btn: { backgroundColor: "#4f46e5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  linkBox: { marginTop: 24, alignItems: "center" },
  linkText: { color: "#94a3b8", fontSize: 14 },
  link: { color: "#818cf8", fontWeight: "600" },
});
