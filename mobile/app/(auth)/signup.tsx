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

import { useAuth } from "../../src/contexts/AuthContext";
import { ApiError } from "../../src/lib/api";
import type { Role } from "../../src/lib/types";

const TRADES = [
  "plumbing",
  "electrical",
  "carpentry",
  "cleaning",
  "ac",
  "painting",
] as const;

export default function SignupScreen() {
  const { t } = useTranslation();
  const { signup } = useAuth();

  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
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
      if (e instanceof ApiError) {
        const body = e.body as Record<string, unknown>;
        const msg =
          (body?.detail as string) ??
          Object.values(body)
            .flat()
            .filter((v) => typeof v === "string")
            .join(" ") ??
          t("common.error");
        setError(msg);
      } else {
        setError(t("common.error"));
      }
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
        contentContainerStyle={styles.container}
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
        <TextInput
          style={styles.input}
          placeholder={t("auth.passwordPlaceholder")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
        />

        {/* Role selector */}
        <Text style={styles.label}>{t("auth.roleLabel")}</Text>
        <View style={styles.roleRow}>
          {(["customer", "tasker"] as Role[]).map((r) => (
            <Pressable
              key={r}
              style={[styles.roleBtn, role === r && styles.roleBtnActive]}
              onPress={() => setRole(r)}
            >
              <Text
                style={[
                  styles.roleBtnText,
                  role === r && styles.roleBtnTextActive,
                ]}
              >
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
                  style={[
                    styles.tradeChip,
                    trade === tr && styles.tradeChipActive,
                  ]}
                  onPress={() => setTrade(tr)}
                >
                  <Text
                    style={[
                      styles.tradeChipText,
                      trade === tr && styles.tradeChipTextActive,
                    ]}
                  >
                    {t(`trades.${tr}` as never)}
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
                placeholder={t("tasker.rating") + " min"}
                value={priceMin}
                onChangeText={setPriceMin}
                keyboardType="number-pad"
              />
              <TextInput
                style={[styles.input, styles.priceInput]}
                placeholder={t("tasker.rating") + " max"}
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
  container: {
    paddingHorizontal: 24,
    paddingTop: 80,
    paddingBottom: 40,
  },
  title: { fontSize: 28, fontWeight: "700", color: "#111", marginBottom: 6 },
  subtitle: { fontSize: 15, color: "#666", marginBottom: 32 },
  label: { fontSize: 14, color: "#444", fontWeight: "600", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 14,
    color: "#111",
  },
  roleRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  roleBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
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
  },
  tradeChipActive: { borderColor: "#1976D2", backgroundColor: "#E3F2FD" },
  tradeChipText: { color: "#555", fontSize: 14 },
  tradeChipTextActive: { color: "#1976D2", fontWeight: "600" },
  priceRow: { flexDirection: "row", gap: 12 },
  priceInput: { flex: 1 },
  error: { color: "#d32f2f", marginBottom: 12, fontSize: 14 },
  button: {
    backgroundColor: "#1976D2",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 24,
  },
  footerText: { color: "#666", fontSize: 14 },
  link: { color: "#1976D2", fontSize: 14, fontWeight: "600" },
});
