import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/contexts/AuthContext";
import { bookingApi } from "../../src/lib/bookingApi";
import type { Booking, BookingStatus } from "../../src/lib/types";
import { useTheme } from "../../src/theme/ThemeContext";
import type { ThemeColors } from "../../src/theme/theme";

type Styles = ReturnType<typeof makeStyles>;

// Cancelled bookings disappear from the list this long after cancellation.
const CANCELLED_RETENTION_MS = 5 * 60 * 1000;

const STATUS_COLOR: Record<BookingStatus, string> = {
  requested: "#FF9800",
  confirmed: "#1976D2",
  in_progress: "#7B1FA2",
  completed: "#388E3C",
  cancelled: "#9E9E9E",
};

const STATUS_ICON: Record<BookingStatus, string> = {
  requested: "⏳",
  confirmed: "✅",
  in_progress: "🔧",
  completed: "🏁",
  cancelled: "✕",
};

function BookingCard({ booking, onPress, s }: { booking: Booking; onPress: () => void; s: Styles }) {
  const { t } = useTranslation();
  const color = STATUS_COLOR[booking.status];
  const statusKey = `booking.status${booking.status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("")}` as never;

  return (
    <Pressable style={s.card} onPress={onPress}>
      <View style={s.cardTop}>
        <Text style={s.cardTrade}>{t(`trades.${booking.trade}` as never)}</Text>
        <View style={[s.badge, { backgroundColor: color + "22" }]}>
          <Text style={[s.badgeText, { color }]}>
            {STATUS_ICON[booking.status]} {t(statusKey)}
          </Text>
        </View>
      </View>
      <View style={s.cardMid}>
        <Text style={s.cardParty} numberOfLines={1}>
          {booking.customer_name} → {booking.tasker_name}
        </Text>
        {booking.quoted_price ? (
          <Text style={s.cardPrice}>EGP {booking.quoted_price}</Text>
        ) : null}
      </View>
      <Text style={s.cardDate}>
        {new Date(booking.created_at).toLocaleDateString()}
      </Text>
    </Pressable>
  );
}

export default function BookingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { accessToken } = useAuth();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useMemo(() => makeStyles(colors), [colors]);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetch = useCallback(
    async (isRefresh = false) => {
      if (!accessToken) return;
      isRefresh ? setRefreshing(true) : setLoading(true);
      setError("");
      try {
        const data = await bookingApi.list(accessToken);
        setBookings(data);
      } catch {
        setError(t("common.error"));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken, t],
  );

  useFocusEffect(useCallback(() => { fetch(); }, [fetch]));

  // Tick every 30s so cancelled bookings drop off without a manual refresh.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  const visibleBookings = useMemo(
    () =>
      bookings.filter((b) => {
        if (b.status !== "cancelled") return true;
        const cancelledAt = new Date(b.updated_at).getTime();
        return now - cancelledAt < CANCELLED_RETENTION_MS;
      }),
    [bookings, now],
  );

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitle}>{t("booking.title")}</Text>
      </View>
      {error ? (
        <View style={s.center}>
          <Text style={s.errorText}>{error}</Text>
          <Pressable style={s.retryBtn} onPress={() => fetch()}>
            <Text style={s.retryText}>{t("common.retry")}</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={visibleBookings}
          keyExtractor={(b) => String(b.id)}
          renderItem={({ item }) => (
            <BookingCard
              booking={item}
              onPress={() => router.push(`/booking/${item.id}`)}
              s={s}
            />
          )}
          contentContainerStyle={s.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetch(true)}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <Text style={s.emptyIcon}>📋</Text>
              <Text style={s.emptyTitle}>{t("booking.noBookings")}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: {
      paddingHorizontal: 20,
      paddingBottom: 12,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    headerTitle: { fontSize: 26, fontWeight: "700", color: c.text },
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    list: { padding: 16, gap: 12 },
    card: {
      backgroundColor: c.surface,
      borderRadius: 14,
      padding: 16,
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    cardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    cardTrade: { fontSize: 15, fontWeight: "700", color: c.text },
    badge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
    badgeText: { fontSize: 12, fontWeight: "600" },
    cardMid: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    cardParty: { fontSize: 13, color: c.textSecondary, flex: 1 },
    cardPrice: { fontSize: 14, fontWeight: "700", color: c.primary },
    cardDate: { fontSize: 12, color: c.textMuted },
    errorText: { color: c.danger, fontSize: 15, marginBottom: 12 },
    retryBtn: {
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 8,
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    retryText: { color: c.primary, fontWeight: "600" },
    emptyWrap: { alignItems: "center", paddingTop: 80 },
    emptyIcon: { fontSize: 48, marginBottom: 12 },
    emptyTitle: { color: c.textMuted, fontSize: 15 },
  });
