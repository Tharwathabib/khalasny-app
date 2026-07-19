import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { marketplaceApi } from "../../src/lib/marketplaceApi";
import type { TaskerListItem, Trade } from "../../src/lib/types";
import { useTheme } from "../../src/theme/ThemeContext";
import type { ThemeColors } from "../../src/theme/theme";

type Styles = ReturnType<typeof makeStyles>;

const TRADES: Trade[] = [
  "plumbing",
  "electrical",
  "carpentry",
  "cleaning",
];

const TRADE_EMOJI: Record<Trade, string> = {
  plumbing: "🔧",
  electrical: "⚡",
  carpentry: "🪚",
  cleaning: "🧹",
};

function StarRow({ rating, s }: { rating: number; s: Styles }) {
  const filled = Math.round(rating);
  return (
    <View style={s.starRow}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Text key={i} style={i < filled ? s.starFilled : s.starEmpty}>★</Text>
      ))}
      <Text style={s.ratingNum}>{rating > 0 ? rating.toFixed(1) : "–"}</Text>
    </View>
  );
}

function TaskerCard({ item, onPress, s }: { item: TaskerListItem; onPress: () => void; s: Styles }) {
  const { t } = useTranslation();
  return (
    <Pressable style={s.card} onPress={onPress}>
      <View style={s.cardHeader}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={s.cardInfo}>
          <View style={s.nameRow}>
            <Text style={s.cardName}>{item.name}</Text>
            {item.verified && (
              <View style={s.verifiedBadge}>
                <Text style={s.verifiedText}>✓ {t("tasker.verified")}</Text>
              </View>
            )}
          </View>
          <Text style={s.cardTrade}>
            {TRADE_EMOJI[item.trade]} {t(`trades.${item.trade}` as never)}
          </Text>
          {item.area ? <Text style={s.cardArea}>📍 {item.area}</Text> : null}
        </View>
      </View>
      <View style={s.cardFooter}>
        <StarRow rating={item.rating_average} s={s} />
        <Text style={s.cardPrice}>
          {t("tasker.priceRange", { min: item.price_min, max: item.price_max })}
        </Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useMemo(() => makeStyles(colors), [colors]);

  const [taskers, setTaskers] = useState<TaskerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTrade, setActiveTrade] = useState<Trade | null>(null);
  const [error, setError] = useState("");

  const fetchTaskers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await marketplaceApi.listTaskers({
        trade: activeTrade ?? undefined,
        search: search || undefined,
      });
      setTaskers(data);
    } catch {
      setError(t("common.error"));
    } finally {
      setLoading(false);
    }
  }, [activeTrade, search, t]);

  useEffect(() => {
    const timer = setTimeout(fetchTaskers, 300);
    return () => clearTimeout(timer);
  }, [fetchTaskers]);

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitle}>{t("home.title")}</Text>
      </View>

      {/* Search bar */}
      <View style={s.searchWrap}>
        <View style={s.searchInner}>
          <Text style={s.searchIcon}>🔍</Text>
          <TextInput
            style={s.searchInput}
            placeholder={t("home.searchPlaceholder")}
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {/* Trade filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.chipsScroll}
        contentContainerStyle={s.chips}
      >
        <Pressable
          style={[s.chip, activeTrade === null && s.chipActive]}
          onPress={() => setActiveTrade(null)}
        >
          <Text style={[s.chipText, activeTrade === null && s.chipTextActive]}>
            {t("common.all")}
          </Text>
        </Pressable>
        {TRADES.map((tr) => (
          <Pressable
            key={tr}
            style={[s.chip, activeTrade === tr && s.chipActive]}
            onPress={() => setActiveTrade(activeTrade === tr ? null : tr)}
          >
            <Text style={[s.chipText, activeTrade === tr && s.chipTextActive]}>
              {TRADE_EMOJI[tr]} {t(`trades.${tr}` as never)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Results */}
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      ) : error ? (
        <View style={s.center}>
          <Text style={s.errorText}>{error}</Text>
          <Pressable style={s.retryBtn} onPress={fetchTaskers}>
            <Text style={s.retryText}>{t("common.retry")}</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={taskers}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TaskerCard
              item={item}
              onPress={() => router.push(`/tasker/${item.id}`)}
              s={s}
            />
          )}
          style={s.results}
          contentContainerStyle={s.list}
          ListEmptyComponent={
            <View style={s.center}>
              <Text style={s.emptyIcon}>🔍</Text>
              <Text style={s.emptyText}>{t("home.noResults")}</Text>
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
    },
    headerTitle: { fontSize: 26, fontWeight: "700", color: c.text },
    searchWrap: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    searchInner: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: c.surfaceMuted,
      borderRadius: 10,
      paddingHorizontal: 10,
    },
    searchIcon: { fontSize: 14, marginRight: 4 },
    searchInput: {
      flex: 1,
      paddingVertical: 10,
      fontSize: 15,
      color: c.text,
    },
    chipsScroll: { flexGrow: 0, flexShrink: 0 },
    chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
    results: { flex: 1 },
    chip: {
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 20,
      paddingHorizontal: 14,
      paddingVertical: 7,
      backgroundColor: c.surface,
    },
    chipActive: { borderColor: c.primary, backgroundColor: c.primarySoft },
    chipText: { fontSize: 13, color: c.textSecondary },
    chipTextActive: { color: c.primary, fontWeight: "600" },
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
    cardHeader: { flexDirection: "row", gap: 12, marginBottom: 10 },
    avatar: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: c.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: { color: "#fff", fontSize: 20, fontWeight: "700" },
    cardInfo: { flex: 1, justifyContent: "center" },
    nameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
    cardName: { fontSize: 16, fontWeight: "700", color: c.text },
    verifiedBadge: {
      backgroundColor: c.primarySoft,
      borderRadius: 10,
      paddingHorizontal: 7,
      paddingVertical: 2,
    },
    verifiedText: { fontSize: 11, color: c.primary, fontWeight: "600" },
    cardTrade: { fontSize: 13, color: c.primary, marginTop: 3 },
    cardArea: { fontSize: 13, color: c.textMuted, marginTop: 2 },
    cardFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 2,
    },
    starRow: { flexDirection: "row", alignItems: "center", gap: 2 },
    starFilled: { color: "#FFC107", fontSize: 14 },
    starEmpty: { color: c.borderStrong, fontSize: 14 },
    ratingNum: { fontSize: 13, color: c.textMuted, marginLeft: 4 },
    cardPrice: { fontSize: 13, color: c.textSecondary, fontWeight: "600" },
    center: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 60 },
    emptyIcon: { fontSize: 40, marginBottom: 12 },
    emptyText: { color: c.textMuted, fontSize: 15 },
    errorText: { color: c.danger, fontSize: 15, marginBottom: 12 },
    retryBtn: {
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 8,
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    retryText: { color: c.primary, fontWeight: "600" },
  });
