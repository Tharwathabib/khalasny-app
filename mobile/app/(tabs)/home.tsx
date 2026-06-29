import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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

import { marketplaceApi } from "../../src/lib/marketplaceApi";
import type { TaskerListItem, Trade } from "../../src/lib/types";

const TRADES: Trade[] = [
  "plumbing",
  "electrical",
  "carpentry",
  "cleaning",
  "ac",
  "painting",
];

function StarRow({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <View style={s.starRow}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Text key={i} style={i < filled ? s.starFilled : s.starEmpty}>
          ★
        </Text>
      ))}
      <Text style={s.ratingNum}>{rating > 0 ? rating.toFixed(1) : "–"}</Text>
    </View>
  );
}

function TaskerCard({
  item,
  onPress,
}: {
  item: TaskerListItem;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable style={s.card} onPress={onPress}>
      <View style={s.cardHeader}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={s.cardInfo}>
          <Text style={s.cardName}>{item.name}</Text>
          <Text style={s.cardTrade}>{t(`trades.${item.trade}` as never)}</Text>
          {item.area ? <Text style={s.cardArea}>{item.area}</Text> : null}
        </View>
      </View>
      <View style={s.cardFooter}>
        <StarRow rating={item.rating_average} />
        <Text style={s.cardPrice}>
          {t("tasker.priceRange", {
            min: item.price_min,
            max: item.price_max,
          })}
        </Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();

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
      <View style={s.header}>
        <Text style={s.headerTitle}>{t("home.title")}</Text>
      </View>

      {/* Search bar */}
      <View style={s.searchWrap}>
        <TextInput
          style={s.searchInput}
          placeholder={t("home.searchPlaceholder")}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {/* Trade filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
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
            <Text
              style={[s.chipText, activeTrade === tr && s.chipTextActive]}
            >
              {t(`trades.${tr}` as never)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Results */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color="#1976D2"
          style={{ marginTop: 48 }}
        />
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
            />
          )}
          contentContainerStyle={s.list}
          ListEmptyComponent={
            <View style={s.center}>
              <Text style={s.emptyText}>{t("home.noResults")}</Text>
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
  searchWrap: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#fff",
  },
  searchInput: {
    backgroundColor: "#f0f2f5",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: "#111",
  },
  chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: "#fff",
  },
  chipActive: { borderColor: "#1976D2", backgroundColor: "#E3F2FD" },
  chipText: { fontSize: 13, color: "#555" },
  chipTextActive: { color: "#1976D2", fontWeight: "600" },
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
  cardHeader: { flexDirection: "row", gap: 12, marginBottom: 10 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#1976D2",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  cardInfo: { flex: 1, justifyContent: "center" },
  cardName: { fontSize: 16, fontWeight: "700", color: "#111" },
  cardTrade: { fontSize: 13, color: "#1976D2", marginTop: 2 },
  cardArea: { fontSize: 13, color: "#888", marginTop: 2 },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  starRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  starFilled: { color: "#FFC107", fontSize: 14 },
  starEmpty: { color: "#ddd", fontSize: 14 },
  ratingNum: { fontSize: 13, color: "#888", marginLeft: 4 },
  cardPrice: { fontSize: 13, color: "#444", fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 },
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
