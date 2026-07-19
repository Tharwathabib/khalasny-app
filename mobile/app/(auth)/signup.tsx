import { Link } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/contexts/AuthContext";
import { extractApiError } from "../../src/lib/api";
import type { Role } from "../../src/lib/types";

const TRADES = [
  "plumbing",
  "electrical",
  "carpentry",
  "cleaning",
] as const;

const TRADE_EMOJI: Record<(typeof TRADES)[number], string> = {
  plumbing: "🔧",
  electrical: "⚡",
  carpentry: "🪚",
  cleaning: "🧹",
};

export default function SignupScreen() {
  const { t } = useTranslation();
  const { signup } = useAuth();
  const insets = useSafeAreaInsets();

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>("customer");
  const [trade, setTrade] = useState<(typeof TRADES)[number]>(TRADES[0]);
  const [area, setArea] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    setError("");
    setLoading(true);
    try {
      await signup({
        phone,
        name,
        password,
        role,
        ...(role === "tasker" && {
          tasker_profile: {
            trade,
            area,
            price_min: parseInt(priceMin, 10) || 0,
            price_max: parseInt(priceMax, 10) || 0,
          },
        }),
      });
    } catch (e) {
      setError(extractApiError(e, t("common.error")));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>{t("auth.signupTitle")}</Text>
        <Text style={styles.subtitle}>{t("auth.signupSubtitle")}</Text>

        <TextInput
          style={styles.input}
          placeholder={t("auth.namePlaceholder")}
          value={name}
          onChangeText={setName}
          autoComplete="name"
          textContentType="name"
        />
        <TextInput
          style={styles.input}
          placeholder={t("auth.phonePlaceholder")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
        />

        <View style={styles.passwordWrap}>
          <TextInput
            style={styles.passwordInput}
            placeholder={t("auth.passwordPlaceholder")}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
            <Text style={styles.eyeIcon}>{showPassword ? "🙈" : "👁️"}</Text>
          </Pressable>
        </View>

        {/* Role selector */}
        <Text style={styles.label}>{t("auth.roleLabel")}</Text>
        <View style={styles.roleRow}>
          {(["customer", "tasker"] as Role[]).map((r) => (
            <Pressable
              key={r}
              style={[styles.roleBtn, role === r && styles.roleBtnActive]}
              onPress={() => setRole(r)}
            >
              <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>
                {r === "customer" ? "👤 " : "🔧 "}
                {t(`auth.role${r.charAt(0).toUpperCase() + r.slice(1)}` as never)}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Tasker-only fields */}
        {role === "tasker" && (
          <>
            <Text style={styles.label}>{t("home.filterBy")}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.tradeRow}
            >
              {TRADES.map((tr) => (
                <Pressable
                  key={tr}
                  style={[styles.tradeChip, trade === tr && styles.tradeChipActive]}
                  onPress={() => setTrade(tr)}
                >
                  <Text style={[styles.tradeChipText, trade === tr && styles.tradeChipTextActive]}>
                    {TRADE_EMOJI[tr]} {t(`trades.${tr}` as never)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <TextInput
              style={styles.input}
              placeholder={t("tasker.area")}
              value={area}
              onChangeText={setArea}
            />
            <View style={styles.priceRow}>
              <TextInput
                style={[styles.input, styles.priceInput]}
                placeholder={t("tasker.priceMin")}
                value={priceMin}
                onChangeText={setPriceMin}
                keyboardType="number-pad"
              />
              <TextInput
                style={[styles.input, styles.priceInput]}
                placeholder={t("tasker.priceMax")}
                value={priceMax}
                onChangeText={setPriceMax}
                keyboardType="number-pad"
              />
            </View>
          </>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSignup}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>{t("auth.signupButton")}</Text>
          )}
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("auth.haveAccount")} </Text>
          <Link href="/(auth)/login" style={styles.link}>
            {t("auth.loginLink")}
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#fff" },
  container: { paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "700", color: "#111", marginBottom: 6 },
  subtitle: { fontSize: 15, color: "#666", marginBottom: 32 },
  label: { fontSize: 14, color: "#444", fontWeight: "600", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    marginBottom: 14,
    color: "#111",
    backgroundColor: "#fafafa",
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
    backgroundColor: "#fafafa",
  },
  passwordInput: { flex: 1, paddingVertical: 13, fontSize: 16, color: "#111" },
  eyeBtn: { padding: 4 },
  eyeIcon: { fontSize: 18 },
  roleRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  roleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#fafafa",
  },
  roleBtnActive: { borderColor: "#1976D2", backgroundColor: "#E3F2FD" },
  roleBtnText: { fontSize: 15, color: "#555", fontWeight: "500" },
  roleBtnTextActive: { color: "#1976D2", fontWeight: "700" },
  tradeRow: { marginBottom: 14 },
  tradeChip: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    backgroundColor: "#fafafa",
  },
  tradeChipActive: { borderColor: "#1976D2", backgroundColor: "#E3F2FD" },
  tradeChipText: { color: "#555", fontSize: 14 },
  tradeChipTextActive: { color: "#1976D2", fontWeight: "600" },
  priceRow: { flexDirection: "row", gap: 12 },
  priceInput: { flex: 1 },
  error: { color: "#d32f2f", marginBottom: 12, fontSize: 14 },
  button: {
    backgroundColor: "#1976D2",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  footerText: { color: "#666", fontSize: 14 },
  link: { color: "#1976D2", fontSize: 14, fontWeight: "600" },
});
