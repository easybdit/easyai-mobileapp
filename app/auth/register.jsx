import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { UserPlus } from "../../lib/icons";
import useAuthStore from "../../store/authStore";

export default function RegisterScreen() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
  const [form, setForm] = useState({ name: "", email: "", password: "", password_confirmation: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const handleRegister = async () => {
    setErrors({});
    setApiError("");
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    if (!form.password) e.password = "Password is required";
    if (form.password !== form.password_confirmation) e.password_confirmation = "Passwords do not match";
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.password_confirmation);
    } catch (err) {
      const validation = err.response?.data?.errors;
      const msg = err.response?.data?.message;
      if (validation) setErrors(validation);
      else setApiError(msg || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={s.flex}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.container}>
          <View style={s.logoBox}>
            <View style={s.logoIcon}><UserPlus color="#fff" size={32} /></View>
            <Text style={s.title}>Create Account</Text>
            <Text style={s.subtitle}>Start your AI workspace</Text>
          </View>

          {apiError ? <View style={s.errorBox}><Text style={s.errorText}>{apiError}</Text></View> : null}

          {[
            { key: "name", label: "Full Name", placeholder: "Murad Hosen", props: {} },
            { key: "email", label: "Email", placeholder: "you@example.com", props: { keyboardType: "email-address", autoCapitalize: "none" } },
            { key: "password", label: "Password", placeholder: "Min 8 characters", props: { secureTextEntry: true } },
            { key: "password_confirmation", label: "Confirm Password", placeholder: "Repeat password", props: { secureTextEntry: true } },
          ].map(({ key, label, placeholder, props }) => (
            <View key={key}>
              <Text style={s.label}>{label}</Text>
              <TextInput
                style={[s.input, errors[key] && s.inputError]}
                placeholder={placeholder} placeholderTextColor="#64748b"
                value={form[key]} onChangeText={set(key)} {...props}
              />
              {errors[key] ? <Text style={s.fieldError}>{errors[key]}</Text> : null}
            </View>
          ))}

          <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Create Account</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.back()} style={s.linkBox}>
            <Text style={s.linkText}>Already have an account? <Text style={s.link}>Sign In</Text></Text>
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
  logoBox: { alignItems: "center", marginBottom: 32 },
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
