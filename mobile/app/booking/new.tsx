import { useLocalSearchParams, useRouter } from "expo-router";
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
import { bookingApi } from "../../src/lib/bookingApi";
import type { PaymentMethod } from "../../src/lib/types";

const PAYMENT_ICON: Record<PaymentMethod, string> = {
  cash: "💵",
  online: "💳",
};

export default function NewBookingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { taskerId } = useLocalSearchParams<{ taskerId: string }>();
  const { accessToken } = useAuth();
  const insets = useSafeAreaInsets();

  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!accessToken) return;
    if (!description.trim()) {
      setError(t("booking.description"));
      return;
    }
    if (!address.trim()) {
      setError(t("booking.address"));
      return;
    }
    setError("");
    setLoading(true);
    try {
      const booking = await bookingApi.create(
        {
          tasker: Number(taskerId),
          description: description.trim(),
          address: address.trim(),
          payment_method: paymentMethod,
        },
        accessToken,
      );
      router.replace(`/booking/${booking.id}`);
    } catch (e) {
      setError(extractApiError(e, t("common.error")));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[s.container, { paddingTop: insets.top + 16 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <Pressable style={s.backRow} onPress={() => router.back()}>
          <Text style={s.backArrow}>←</Text>
          <Text style={s.backText}>{t("common.back")}</Text>
        </Pressable>
        <Text style={s.title}>{t("booking.newBooking")}</Text>

        <Text style={s.label}>{t("booking.description")}</Text>
        <TextInput
          style={[s.input, s.multiline]}
          placeholder={t("booking.descriptionPlaceholder")}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        <Text style={s.label}>{t("booking.address")}</Text>
        <TextInput
          style={s.input}
          placeholder={t("booking.addressPlaceholder")}
          value={address}
          onChangeText={setAddress}
        />

        <Text style={s.label}>{t("booking.paymentMethod")}</Text>
        <View style={s.payRow}>
          {(["cash", "online"] as PaymentMethod[]).map((m) => (
            <Pressable
              key={m}
              style={[s.payBtn, paymentMethod === m && s.payBtnActive]}
              onPress={() => setPaymentMethod(m)}
            >
              <Text style={s.payIcon}>{PAYMENT_ICON[m]}</Text>
              <Text style={[s.payBtnText, paymentMethod === m && s.payBtnTextActive]}>
                {t(`booking.${m}`)}
              </Text>
            </Pressable>
          ))}
        </View>

        {error ? <Text style={s.error}>{error}</Text> : null}

        <Pressable
          style={[s.button, loading && s.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.buttonText}>{t("common.confirm")}</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#fff" },
  container: { paddingHorizontal: 24, paddingBottom: 40 },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 24,
  },
  backArrow: { fontSize: 20, color: "#1976D2" },
  backText: { fontSize: 15, color: "#1976D2", fontWeight: "600" },
  title: { fontSize: 26, fontWeight: "700", color: "#111", marginBottom: 24 },
  label: { fontSize: 14, fontWeight: "600", color: "#444", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    marginBottom: 20,
    color: "#111",
    backgroundColor: "#fafafa",
  },
  multiline: { minHeight: 110 },
  payRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  payBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fafafa",
  },
  payBtnActive: { borderColor: "#1976D2", backgroundColor: "#E3F2FD" },
  payIcon: { fontSize: 22 },
  payBtnText: { fontSize: 14, color: "#555", fontWeight: "500" },
  payBtnTextActive: { color: "#1976D2", fontWeight: "700" },
  error: { color: "#d32f2f", marginBottom: 12, fontSize: 14 },
  button: {
    backgroundColor: "#1976D2",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
