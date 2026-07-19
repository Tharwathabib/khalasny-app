import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  const { accessToken, user } = useAuth();
  const insets = useSafeAreaInsets();
  const isTasker = user?.role === "tasker";

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    if (!accessToken || !id) return;
    setLoading(true);
    try {
      const data = await bookingApi.get(Number(id), accessToken);
      setBooking(data);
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
    setActionError("");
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
      setActionError(msg);
    } finally {
      setActionLoading(false);
    }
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
        <Pressable style={s.outlineBtn} onPress={() => router.back()}>
          <Text style={s.outlineBtnText}>{t("common.back")}</Text>
        </Pressable>
      </View>
    );
  }

  const color = STATUS_COLOR[booking.status];
  const statusKey = `booking.status${booking.status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("")}` as never;

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      {/* Back */}
      <Pressable
        style={[s.backRow, { paddingTop: insets.top + 12 }]}
        onPress={() => router.back()}
      >
        <Text style={s.backArrow}>←</Text>
        <Text style={s.backText}>{t("common.back")}</Text>
      </Pressable>

      {/* Status badge */}
      <View style={[s.statusBadge, { backgroundColor: color + "22" }]}>
        <Text style={[s.statusBadgeText, { color }]}>{t(statusKey)}</Text>
      </View>

      {/* Party info */}
      <View style={s.section}>
        <InfoRow label={t("booking.customer")} value={booking.customer_name} />
        <InfoRow label={t("booking.tasker")} value={booking.tasker_name} />
      </View>

      {/* Job details */}
      <View style={s.section}>
        <InfoRow label={t("booking.description")} value={booking.description} />
        <InfoRow label={t("booking.address")} value={booking.address} />
        <InfoRow
          label={t("booking.paymentMethod")}
          value={t(`booking.${booking.payment_method}`)}
        />
        {booking.quoted_price ? (
          <InfoRow label={t("booking.quotedPrice")} value={`EGP ${booking.quoted_price}`} />
        ) : null}
        <InfoRow
          label={t("booking.bookedOn")}
          value={new Date(booking.created_at).toLocaleDateString()}
        />
      </View>

      {/* ── TASKER ACTIONS ─────────────────────────────────── */}
      {isTasker && booking.status === "requested" && (
        <View style={s.section}>
          <Text style={s.sectionTitle}>{t("booking.setPrice")}</Text>
          <TextInput
            style={s.input}
            placeholder={t("booking.pricePlaceholder")}
            value={quotedPrice}
            onChangeText={setQuotedPrice}
            keyboardType="number-pad"
          />
          <Pressable
            style={[s.primaryBtn, (actionLoading || !quotedPrice) && s.btnDisabled]}
            disabled={actionLoading || !quotedPrice}
            onPress={() => doAction("confirmed", { quoted_price: parseInt(quotedPrice, 10) })}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>{t("booking.confirmBooking")}</Text>
            )}
          </Pressable>
        </View>
      )}

      {isTasker && booking.status === "confirmed" && (
        <View style={s.actionWrap}>
          <Pressable
            style={[s.primaryBtn, actionLoading && s.btnDisabled]}
            disabled={actionLoading}
            onPress={() => doAction("in_progress")}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>{t("booking.startJob")}</Text>
            )}
          </Pressable>
        </View>
      )}

      {isTasker && booking.status === "in_progress" && (
        <View style={s.actionWrap}>
          <Pressable
            style={[s.successBtn, actionLoading && s.btnDisabled]}
            disabled={actionLoading}
            onPress={() => doAction("completed")}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.primaryBtnText}>{t("booking.markCompleted")}</Text>
            )}
          </Pressable>
        </View>
      )}

      {/* ── CUSTOMER STATUS MESSAGES ───────────────────────── */}
      {!isTasker && booking.status === "requested" && (
        <View style={s.waitingBox}>
          <Text style={s.waitingIcon}>⏳</Text>
          <Text style={s.waitingText}>{t("booking.waitingForTasker")}</Text>
        </View>
      )}

      {!isTasker && booking.status === "confirmed" && (
        <View style={s.waitingBox}>
          <Text style={s.waitingIcon}>✅</Text>
          <Text style={s.waitingText}>
            {t("booking.taskerConfirmedPrice", { price: booking.quoted_price })}
          </Text>
        </View>
      )}

      {!isTasker && booking.status === "in_progress" && (
        <View style={s.waitingBox}>
          <Text style={s.waitingIcon}>🔧</Text>
          <Text style={s.waitingText}>{t("booking.workInProgress")}</Text>
        </View>
      )}

      {!isTasker && booking.status === "completed" && (
        <View style={s.actionWrap}>
          <Pressable
            style={s.primaryBtn}
            onPress={() => router.push(`/booking/${booking.id}/review`)}
          >
            <Text style={s.primaryBtnText}>{t("booking.leaveReview")}</Text>
          </Pressable>
        </View>
      )}

      {actionError ? (
        <Text style={s.actionErrorText}>{actionError}</Text>
      ) : null}

      {/* Cancel — both roles while requested or confirmed */}
      {(booking.status === "requested" || booking.status === "confirmed") && (
        confirmingCancel ? (
          <View style={[s.section, s.actionWrap]}>
            <Text style={s.sectionTitle}>{t("booking.cancelConfirm")}</Text>
            <View style={s.rowGap}>
              <Pressable
                style={[s.cancelBtn, { flex: 1 }]}
                onPress={() => { doAction("cancelled"); setConfirmingCancel(false); }}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator color="#d32f2f" />
                ) : (
                  <Text style={s.cancelBtnText}>{t("booking.yesCancel")}</Text>
                )}
              </Pressable>
              <Pressable
                style={[s.outlineBtn, { flex: 1 }]}
                onPress={() => setConfirmingCancel(false)}
              >
                <Text style={s.outlineBtnText}>{t("booking.keepBooking")}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={s.actionWrap}>
            <Pressable
              style={s.cancelBtn}
              onPress={() => setConfirmingCancel(true)}
              disabled={actionLoading}
            >
              <Text style={s.cancelBtnText}>{t("common.cancel")}</Text>
            </Pressable>
          </View>
        )
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7fa" },
  content: { paddingBottom: 48 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 20,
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
  actionWrap: { marginHorizontal: 16, marginTop: 10 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  infoLabel: { fontSize: 14, color: "#888", flex: 1 },
  infoValue: { fontSize: 14, color: "#111", fontWeight: "500", flex: 2, textAlign: "right" },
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
    paddingVertical: 15,
    alignItems: "center",
  },
  successBtn: {
    backgroundColor: "#388E3C",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  cancelBtn: {
    borderWidth: 1.5,
    borderColor: "#d32f2f",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: "#1976D2",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  waitingBox: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    gap: 10,
  },
  waitingIcon: { fontSize: 36 },
  waitingText: { fontSize: 14, color: "#555", textAlign: "center", lineHeight: 22 },
  btnDisabled: { opacity: 0.5 },
  primaryBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  cancelBtnText: { color: "#d32f2f", fontSize: 15, fontWeight: "600" },
  outlineBtnText: { color: "#1976D2", fontSize: 15, fontWeight: "600" },
  rowGap: { flexDirection: "row", gap: 10 },
  actionErrorText: { color: "#d32f2f", fontSize: 14, marginHorizontal: 20, marginTop: 8 },
  errorText: { color: "#d32f2f", fontSize: 15, marginBottom: 16, textAlign: "center" },
});
