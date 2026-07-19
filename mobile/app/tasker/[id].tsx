import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/contexts/AuthContext";
import { marketplaceApi } from "../../src/lib/marketplaceApi";
import type { Review, TaskerDetail } from "../../src/lib/types";

function Stars({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <View style={s.starRow}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Text key={i} style={i < filled ? s.starFilled : s.starEmpty}>★</Text>
      ))}
    </View>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <View style={s.reviewCard}>
      <Stars rating={review.rating} />
      {review.comment ? (
        <Text style={s.reviewComment}>{review.comment}</Text>
      ) : null}
      <Text style={s.reviewDate}>
        {new Date(review.created_at).toLocaleDateString()}
      </Text>
    </View>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={s.statBox}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

export default function TaskerDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { accessToken, user } = useAuth();
  const insets = useSafeAreaInsets();
  const isCustomer = user?.role === "customer";

  const [tasker, setTasker] = useState<TaskerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    marketplaceApi
      .getTasker(Number(id))
      .then(setTasker)
      .catch(() => setError(t("common.error")))
      .finally(() => setLoading(false));
  }, [id, t]);

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#1976D2" />
      </View>
    );
  }

  if (error || !tasker) {
    return (
      <View style={s.center}>
        <Text style={s.errorText}>{error || t("common.error")}</Text>
        <Pressable style={s.outlineBtn} onPress={() => router.back()}>
          <Text style={s.outlineBtnText}>{t("common.back")}</Text>
        </Pressable>
      </View>
    );
  }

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

      {/* Avatar + name */}
      <View style={s.heroRow}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{tasker.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={s.heroInfo}>
          <View style={s.nameRow}>
            <Text style={s.heroName}>{tasker.name}</Text>
            {tasker.verified && (
              <View style={s.verifiedBadge}>
                <Text style={s.verifiedText}>✓ {t("tasker.verified")}</Text>
              </View>
            )}
          </View>
          <Text style={s.heroTrade}>{t(`trades.${tasker.trade}` as never)}</Text>
          {tasker.area ? <Text style={s.heroArea}>📍 {tasker.area}</Text> : null}
        </View>
      </View>

      {/* Stats */}
      <View style={s.statsRow}>
        <StatBox
          label={t("tasker.rating")}
          value={tasker.rating_average > 0 ? tasker.rating_average.toFixed(1) : "–"}
        />
        <View style={s.statDivider} />
        <StatBox label={t("tasker.reviews")} value={tasker.rating_count} />
        <View style={s.statDivider} />
        <StatBox label={t("tasker.jobsDone")} value={tasker.jobs_completed} />
      </View>

      {/* Price */}
      <View style={s.section}>
        <Text style={s.priceLabel}>{t("tasker.priceRange", { min: tasker.price_min, max: tasker.price_max })}</Text>
      </View>

      {/* Bio */}
      {tasker.bio ? (
        <View style={s.section}>
          <Text style={s.sectionTitle}>{t("tasker.bio")}</Text>
          <Text style={s.bioText}>{tasker.bio}</Text>
        </View>
      ) : null}

      {/* Reviews */}
      {tasker.latest_reviews.length > 0 && (
        <View style={s.section}>
          <Text style={s.sectionTitle}>{t("tasker.reviews")}</Text>
          {tasker.latest_reviews.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </View>
      )}

      {/* Book now — customers only */}
      {accessToken && isCustomer && (
        <Pressable
          style={s.bookBtn}
          onPress={() =>
            router.push({ pathname: "/booking/new", params: { taskerId: tasker.user_id } })
          }
        >
          <Text style={s.bookBtnText}>{t("tasker.bookNow")}</Text>
        </Pressable>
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
    paddingBottom: 16,
  },
  backArrow: { fontSize: 20, color: "#1976D2" },
  backText: { fontSize: 15, color: "#1976D2", fontWeight: "600" },
  heroRow: {
    flexDirection: "row",
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: "#fff",
    alignItems: "center",
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#1976D2",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 28, fontWeight: "700" },
  heroInfo: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  heroName: { fontSize: 22, fontWeight: "700", color: "#111" },
  verifiedBadge: {
    backgroundColor: "#E8F5E9",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  verifiedText: { fontSize: 12, color: "#388E3C", fontWeight: "600" },
  heroTrade: { fontSize: 14, color: "#1976D2", marginTop: 4 },
  heroArea: { fontSize: 13, color: "#888", marginTop: 3 },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "#fff",
    marginTop: 1,
    paddingVertical: 18,
    alignItems: "center",
  },
  statBox: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 22, fontWeight: "700", color: "#111" },
  statLabel: { fontSize: 12, color: "#888", marginTop: 3 },
  statDivider: { width: 1, height: 32, backgroundColor: "#f0f0f0" },
  section: {
    backgroundColor: "#fff",
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#111", marginBottom: 10 },
  priceLabel: { fontSize: 17, fontWeight: "700", color: "#1976D2" },
  bioText: { fontSize: 15, color: "#444", lineHeight: 22 },
  reviewCard: {
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingTop: 12,
    marginTop: 12,
  },
  starRow: { flexDirection: "row", gap: 3, marginBottom: 6 },
  starFilled: { color: "#FFC107", fontSize: 16 },
  starEmpty: { color: "#ddd", fontSize: 16 },
  reviewComment: { fontSize: 14, color: "#444", lineHeight: 20, marginBottom: 4 },
  reviewDate: { fontSize: 12, color: "#aaa" },
  bookBtn: {
    margin: 20,
    backgroundColor: "#1976D2",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  bookBtnText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  errorText: { color: "#d32f2f", fontSize: 15, marginBottom: 16, textAlign: "center" },
  outlineBtn: {
    borderWidth: 1,
    borderColor: "#1976D2",
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  outlineBtnText: { color: "#1976D2", fontWeight: "600" },
});
