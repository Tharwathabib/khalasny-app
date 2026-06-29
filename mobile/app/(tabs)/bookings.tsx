import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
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

import { useAuth } from "../../src/contexts/AuthContext";
import { bookingApi } from "../../src/lib/bookingApi";
import type { Booking, BookingStatus } from "../../src/lib/types";

const STATUS_COLOR: Record<BookingStatus, string> = {
  requested: "#FF9800",
  confirmed: "#1976D2",
  in_progress: "#7B1FA2",
  completed: "#388E3C",
  cancelled: "#9E9E9E",
};

function BookingCard({
  booking,
  onPress,
}: {
  booking: Booking;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const color = STATUS_COLOR[booking.status];
  return (
    <Pressable style={s.card} onPress={onPress}>
      <View style={s.cardTop}>
        <Text style={s.cardTrade}>{t(`trades.${booking.trade}` as never)}</Text>
        <View style={[s.badge, { backgroundColor: color + "22" }]}>
          <Text style={[s.badgeText, { color }]}>
            {t(`booking.status${booking.status.charAt(0).toUpperCase() + booking.status.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()).slice(1)}` as never)}
          </Text>
        </View>
      </View>
      <Text style={s.cardParty}>
        {booking.customer_name} → {booking.tasker_name}
      </Text>
      {booking.quoted_price ? (
        <Text style={s.cardPrice}>EGP {booking.quoted_price}</Text>
      ) : null}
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

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#1976D2" />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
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
          data={bookings}
          keyExtractor={(b) => String(b.id)}
          renderItem={({ item }) => (
            <BookingCard
              booking={item}
              onPress={() => router.push(`/booking/${item.id}`)}
            />
          )}
          contentContainerStyle={s.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetch(true)}
            />
          }
          ListEmptyComponent={
            <View style={s.center}>
              <Text style={s.emptyText}>{t("booking.noBookings")}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7fa" },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 12,
    backgroundColor: "#fff",
  },
  headerTitle: { fontSize: 26, fontWeight: "700", color: "#111" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: "#fff",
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
    marginBottom: 6,
  },
  cardTrade: { fontSize: 15, fontWeight: "700", color: "#111" },
  badge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  cardParty: { fontSize: 13, color: "#555", marginBottom: 4 },
  cardPrice: { fontSize: 14, fontWeight: "600", color: "#1976D2", marginBottom: 4 },
  cardDate: { fontSize: 12, color: "#aaa" },
  errorText: { color: "#d32f2f", fontSize: 15, marginBottom: 12 },
  retryBtn: {
    borderWidth: 1,
    borderColor: "#1976D2",
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  retryText: { color: "#1976D2", fontWeight: "600" },
  emptyText: { color: "#888", fontSize: 15 },
});
