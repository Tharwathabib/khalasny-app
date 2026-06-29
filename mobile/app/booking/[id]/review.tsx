import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "../../../src/contexts/AuthContext";
import { ApiError } from "../../../src/lib/api";
import { bookingApi } from "../../../src/lib/bookingApi";

export default function ReviewScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { accessToken } = useAuth();

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!accessToken || rating === 0) return;
    setError("");
    setLoading(true);
    try {
      await bookingApi.submitReview(
        Number(id),
        { rating, comment: comment.trim() },
        accessToken,
      );
      router.back();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? ((e.body as { detail?: string })?.detail ?? t("common.error"))
          : t("common.error"),
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={s.container}>
        <Pressable style={s.backRow} onPress={() => router.back()}>
          <Text style={s.backArrow}>←</Text>
          <Text style={s.backText}>{t("common.back")}</Text>
        </Pressable>

        <Text style={s.title}>Leave a review</Text>
        <Text style={s.subtitle}>How was the job?</Text>

        {/* Star picker */}
        <View style={s.stars}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setRating(n)}>
              <Text style={[s.star, n <= rating ? s.starFilled : s.starEmpty]}>
                ★
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={[s.input, s.multiline]}
          placeholder="Add a comment (optional)"
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {error ? <Text style={s.error}>{error}</Text> : null}

        <Pressable
          style={[
            s.button,
            (loading || rating === 0) && s.buttonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={loading || rating === 0}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.buttonText}>{t("common.done")}</Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#fff" },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 56 },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 24,
  },
  backArrow: { fontSize: 20, color: "#1976D2" },
  backText: { fontSize: 15, color: "#1976D2", fontWeight: "600" },
  title: { fontSize: 26, fontWeight: "700", color: "#111", marginBottom: 6 },
  subtitle: { fontSize: 15, color: "#666", marginBottom: 28 },
  stars: { flexDirection: "row", gap: 12, marginBottom: 28 },
  star: { fontSize: 44 },
  starFilled: { color: "#FFC107" },
  starEmpty: { color: "#ddd" },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 20,
    color: "#111",
  },
  multiline: { minHeight: 100 },
  error: { color: "#d32f2f", marginBottom: 12, fontSize: 14 },
  button: {
    backgroundColor: "#1976D2",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
