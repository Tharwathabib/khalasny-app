import { useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputKeyPressEventData,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/contexts/AuthContext";
import { ApiError } from "../../src/lib/api";

const CODE_LENGTH = 6;

export default function VerifyScreen() {
  const { t } = useTranslation();
  const { verifyOtp } = useAuth();
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const insets = useSafeAreaInsets();

  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const isFilled = digits.every((d) => d !== "");

  function handleChange(text: string, index: number) {
    const cleaned = text.replace(/\D/g, "").slice(0, 1);
    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (cleaned && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
    if (next.every((d) => d !== "")) {
      submitCode(next.join(""));
    }
  }

  function handleKeyPress(
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number,
  ) {
    if (e.nativeEvent.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  async function submitCode(code: string) {
    if (!phone) return;
    setError("");
    setLoading(true);
    try {
      await verifyOtp({ phone, code });
    } catch (e) {
      setDigits(Array(CODE_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
      if (e instanceof ApiError) {
        setError((e.body as { detail?: string })?.detail ?? t("common.error"));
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
      <View style={[styles.container, { paddingTop: insets.top + 48 }]}>
        <View style={styles.iconWrap}>
          <Text style={styles.icon}>📱</Text>
        </View>

        <Text style={styles.title}>{t("auth.verifyTitle")}</Text>
        <Text style={styles.subtitle}>
          {t("auth.verifySubtitle", { phone: phone ?? "" })}
        </Text>

        <View style={styles.codeRow}>
          {digits.map((digit, i) => (
            <TextInput
              key={i}
              ref={(r) => { inputRefs.current[i] = r; }}
              style={[styles.digitBox, digit ? styles.digitBoxFilled : null]}
              value={digit}
              onChangeText={(v) => handleChange(v, i)}
              onKeyPress={(e) => handleKeyPress(e, i)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              autoFocus={i === 0}
            />
          ))}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {loading ? (
          <ActivityIndicator size="large" color="#1976D2" style={{ marginTop: 24 }} />
        ) : (
          <Pressable
            style={[styles.button, !isFilled && styles.buttonDisabled]}
            onPress={() => submitCode(digits.join(""))}
            disabled={!isFilled}
          >
            <Text style={styles.buttonText}>{t("auth.verifyButton")}</Text>
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#fff" },
  container: { flex: 1, paddingHorizontal: 24, alignItems: "center" },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "#E3F2FD",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  icon: { fontSize: 36 },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111",
    marginBottom: 6,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    color: "#666",
    marginBottom: 40,
    textAlign: "center",
    lineHeight: 22,
  },
  codeRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  digitBox: {
    width: 46,
    height: 56,
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderRadius: 12,
    textAlign: "center",
    fontSize: 22,
    fontWeight: "700",
    color: "#111",
    backgroundColor: "#fafafa",
  },
  digitBoxFilled: { borderColor: "#1976D2", backgroundColor: "#E3F2FD" },
  error: {
    color: "#d32f2f",
    marginBottom: 12,
    fontSize: 14,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#1976D2",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 56,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
