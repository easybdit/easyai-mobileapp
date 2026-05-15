import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  ActivityIndicator, KeyboardAvoidingView,
  Platform, ScrollView, StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { UserPlus, User, Mail, Lock, AlertCircle } from "../../lib/icons";
import useAuthStore from "../../store/authStore";

export default function RegisterScreen() {
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const register = useAuthStore((s) => s.register);

  const [form, setForm] = useState({
    name: "", email: "", password: "", password_confirmation: "",
  });
  const [errors,   setErrors]   = useState({});
  const [loading,  setLoading]  = useState(false);
  const [apiError, setApiError] = useState("");

  const set = (key) => (val) => {
    setForm((f) => ({ ...f, [key]: val }));
    setErrors((e) => ({ ...e, [key]: "" }));
    setApiError("");
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim())       e.name = "Full name is required";
    if (!form.email.trim())      e.email = "Email is required";
    else if (!form.email.includes("@")) e.email = "Enter a valid email";
    if (!form.password)          e.password = "Password is required";
    else if (form.password.length < 8) e.password = "Minimum 8 characters";
    if (form.password !== form.password_confirmation)
      e.password_confirmation = "Passwords do not match";
    return e;
  };

  const handleRegister = async () => {
    setErrors({});
    setApiError("");
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }

    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim().toLowerCase(), form.password, form.password_confirmation);
    } catch (err) {
      const status     = err.response?.status;
      const validation = err.response?.data?.errors;
      const msg        = err.response?.data?.message;

      if (validation) {
        setErrors(validation);
      } else if (status === 422) {
        setApiError(msg || "Please check your details and try again.");
      } else if (!err.response) {
        setApiError("Cannot connect to server. Check your internet connection.");
      } else {
        setApiError(msg || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: "name",                  label: "Full Name",       placeholder: "Murad Hosen",         icon: User,  props: {} },
    { key: "email",                 label: "Email address",   placeholder: "you@example.com",     icon: Mail,  props: { keyboardType: "email-address", autoCapitalize: "none", autoCorrect: false } },
    { key: "password",              label: "Password",        placeholder: "Min 8 characters",    icon: Lock,  props: { secureTextEntry: true } },
    { key: "password_confirmation", label: "Confirm Password",placeholder: "Repeat your password",icon: Lock,  props: { secureTextEntry: true } },
  ];

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <View style={s.logoBox}>
          <View style={s.logoIcon}>
            <UserPlus color="#fff" size={30} />
          </View>
          <Text style={s.title}>Create Account</Text>
          <Text style={s.subtitle}>Start your AI workspace today</Text>
        </View>

        {/* Error */}
        {apiError ? (
          <View style={s.errorBanner}>
            <AlertCircle color="#f87171" size={16} />
            <Text style={s.errorMsg}>{apiError}</Text>
          </View>
        ) : null}

        {/* Fields */}
        {fields.map(({ key, label, placeholder, icon: Icon, props }) => (
          <View key={key} style={s.fieldWrap}>
            <Text style={s.label}>{label}</Text>
            <View style={[s.inputWrap, errors[key] && s.inputError]}>
              <Icon color={errors[key] ? "#ef4444" : "#334155"} size={18} />
              <TextInput
                style={s.input}
                placeholder={placeholder}
                placeholderTextColor="#374151"
                value={form[key]}
                onChangeText={set(key)}
                returnKeyType="next"
                {...props}
              />
            </View>
            {errors[key] ? <Text style={s.fieldError}>{errors[key]}</Text> : null}
          </View>
        ))}

        {/* Submit */}
        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={s.btnText}>Creating account...</Text>
            </View>
          ) : (
            <Text style={s.btnText}>Create Account</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={s.linkBox} activeOpacity={0.7}>
          <Text style={s.linkText}>
            Already have an account?{" "}
            <Text style={s.link}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex:   { flex: 1, backgroundColor: "#0a0f1e" },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },

  logoBox:  { alignItems: "center", marginBottom: 32, marginTop: 10 },
  logoIcon: {
    width: 72, height: 72, backgroundColor: "#4f46e5",
    borderRadius: 22, alignItems: "center", justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#6366f1", shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 16, elevation: 12,
  },
  title:    { color: "#fff", fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: "#475569", fontSize: 15, marginTop: 6 },

  errorBanner: {
    flexDirection: "row", alignItems: "flex-start", gap: 10,
    backgroundColor: "#1a0505", borderWidth: 1, borderColor: "#7f1d1d",
    borderRadius: 14, padding: 14, marginBottom: 20,
  },
  errorMsg: { color: "#f87171", fontSize: 14, fontWeight: "500", flex: 1, lineHeight: 20 },

  fieldWrap: { marginBottom: 14 },
  label:     { color: "#94a3b8", fontSize: 13, fontWeight: "600", marginBottom: 8 },
  inputWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "#111827", borderRadius: 14,
    borderWidth: 1.5, borderColor: "#1f2937",
    paddingHorizontal: 16, paddingVertical: 13,
  },
  inputError: { borderColor: "#ef4444" },
  input:      { flex: 1, color: "#f1f5f9", fontSize: 15 },
  fieldError: { color: "#f87171", fontSize: 12, marginTop: 6, marginLeft: 2 },

  btn: {
    backgroundColor: "#4f46e5", borderRadius: 16,
    paddingVertical: 16, alignItems: "center", marginTop: 8,
    shadowColor: "#6366f1", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 8,
  },
  btnDisabled: { opacity: 0.7 },
  btnText:     { color: "#fff", fontSize: 16, fontWeight: "700" },

  linkBox:  { marginTop: 24, alignItems: "center" },
  linkText: { color: "#64748b", fontSize: 14 },
  link:     { color: "#818cf8", fontWeight: "600" },
});
