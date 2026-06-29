import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "../../src/contexts/AuthContext";
import { ApiError } from "../../src/lib/api";
import { bookingApi } from "../../src/lib/bookingApi";
import type { Booking, BookingStatus } from "../../src/lib/types";

const STATUS_COLOR: Record<BookingStatus, string> = {
  requested: "#FF9800",
  confirmed: "#1976D2",
  in_progress: "#7B1FA2",
  completed: "#388E3C",
  cancelled: "#9E9E9E",
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue}>{value}</Text>
    </View>
  );
}

export default function BookingDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { accessToken } = useAuth();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [quotedPrice, setQuotedPrice] = useState("");

  const load = useCallback(async () => {
    if (!accessToken || !id) return;
    setLoading(true);
    try {
      const list = await bookingApi.list(accessToken);
      const found = list.find((b) => b.id === Number(id));
      if (found) setBooking(found);
      else setError(t("common.error"));
    } catch {
      setError(t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [accessToken, id, t]);

  useEffect(() => { load(); }, [load]);

  async function doAction(newStatus: BookingStatus, extras?: { quoted_price?: number }) {
    if (!accessToken || !booking) return;
    setActionLoading(true);
    try {
      const updated = await bookingApi.updateStatus(
        booking.id,
        { status: newStatus, ...extras },
        accessToken,
      );
      setBooking(updated);
    } catch (e) {
      const msg =
        e instanceof ApiError
          ? ((e.body as { detail?: string })?.detail ?? t("common.error"))
          : t("common.error");
      Alert.alert(t("common.error"), msg);
    } finally {
      setActionLoading(false);
    }
  }

  function confirmCancel() {
    Alert.alert(t("booking.statusCancelled"), t("common.confirm") + "?", [
      { text: t("common.no"), style: "cancel" },
      { text: t("common.yes"), style: "destructive", onPress: () => doAction("cancelled") },
    ]);
  }

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#1976D2" />
      </View>
    );
  }

  if (error || !booking) {
    return (
      <View style={s.center}>
        <Text style={s.errorText}>{error || t("common.error")}</Text>
        <Pressable style={s.btn} onPress={() => router.back()}>
          <Text style={s.btnText}>{t("common.back")}</Text>
        </Pressable>
      </View>
    );
  }

  const color = STATUS_COLOR[booking.status];
  const statusLabel = t(
    `booking.status${booking.status
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join("")}` as never,
  );

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      {/* Back */}
      <Pressable style={s.backRow} onPress={() => router.back()}>
        <Text style={s.backArrow}>←</Text>
        <Text style={s.backText}>{t("common.back")}</Text>
      </Pressable>

      {/* Status badge */}
      <View style={[s.statusBadge, { backgroundColor: color + "22" }]}>
        <Text style={[s.statusBadgeText, { color }]}>{statusLabel}</Text>
      </View>

      {/* Details */}
      <View style={s.section}>
        <InfoRow label={t("booking.description")} value={booking.description} />
        <InfoRow label={t("booking.address")} value={booking.address} />
        <InfoRow
          label={t("booking.paymentMethod")}
          value={t(`booking.${booking.payment_method}`)}
        />
        {booking.quoted_price ? (
          <InfoRow
            label="Quoted price"
            value={`EGP ${booking.quoted_price}`}
          />
        ) : null}
        <InfoRow
          label="Date"
          value={new Date(booking.created_at).toLocaleDateString()}
        />
      </View>

      {/* Tasker actions */}
      {booking.status === "requested" && (
        <View style={s.section}>
          <Text style={s.sectionTitle}>Confirm booking</Text>
          <TextInput
            style={s.input}
            placeholder="Quoted price (EGP)"
            value={quotedPrice}
            onChangeText={setQuotedPrice}
            keyboardType="number-pad"
          />
          <Pressable
            style={[s.primaryBtn, actionLoading && s.btnDisabled]}
            disabled={actionLoading || !quotedPrice}
            onPress={() =>
              doAction("confirmed", { quoted_price: parseInt(quotedPrice, 10) })
            }
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>{t("booking.statusConfirmed")}</Text>
            )}
          </Pressable>
        </View>
      )}

      {booking.status === "confirmed" && (
        <Pressable
          style={[s.primaryBtn, s.sectionMargin, actionLoading && s.btnDisabled]}
          disabled={actionLoading}
          onPress={() => doAction("in_progress")}
        >
          {actionLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.primaryBtnText}>{t("booking.statusInProgress")}</Text>
          )}
        </Pressable>
      )}

      {booking.status === "in_progress" && (
        <Pressable
          style={[s.successBtn, s.sectionMargin, actionLoading && s.btnDisabled]}
          disabled={actionLoading}
          onPress={() => doAction("completed")}
        >
          {actionLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={s.primaryBtnText}>{t("booking.statusCompleted")}</Text>
          )}
        </Pressable>
      )}

      {/* Customer: leave a review after completion */}
      {booking.status === "completed" && (
        <Pressable
          style={[s.primaryBtn, s.sectionMargin]}
          onPress={() => router.push(`/booking/${booking.id}/review`)}
        >
          <Text style={s.primaryBtnText}>Leave a review</Text>
        </Pressable>
      )}

      {/* Cancel button */}
      {(booking.status === "requested" || booking.status === "confirmed") && (
        <Pressable
          style={[s.cancelBtn, s.sectionMargin]}
          onPress={confirmCancel}
          disabled={actionLoading}
        >
          <Text style={s.cancelBtnText}>{t("booking.statusCancelled")}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7fa" },
  content: { paddingBottom: 48 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 12,
  },
  backArrow: { fontSize: 20, color: "#1976D2" },
  backText: { fontSize: 15, color: "#1976D2", fontWeight: "600" },
  statusBadge: {
    alignSelf: "flex-start",
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  statusBadgeText: { fontSize: 13, fontWeight: "700" },
  section: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    padding: 16,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#111", marginBottom: 12 },
  sectionMargin: { marginHorizontal: 16, marginTop: 10, borderRadius: 14 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  infoLabel: { fontSize: 14, color: "#888" },
  infoValue: { fontSize: 14, color: "#111", fontWeight: "500", flex: 1, textAlign: "right" },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
    color: "#111",
  },
  primaryBtn: {
    backgroundColor: "#1976D2",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    padding: 16,
  },
  successBtn: {
    backgroundColor: "#388E3C",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    padding: 16,
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: "#d32f2f",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    padding: 16,
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  cancelBtnText: { color: "#d32f2f", fontSize: 16, fontWeight: "600" },
  btn: {
    borderWidth: 1,
    borderColor: "#1976D2",
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  btnText: { color: "#1976D2", fontWeight: "600" },
  errorText: { color: "#d32f2f", fontSize: 15, marginBottom: 12 },
});
