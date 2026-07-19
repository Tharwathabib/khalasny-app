import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/contexts/AuthContext";
import { devApi } from "../../src/lib/devApi";
import type { PendingTasker } from "../../src/lib/types";
import { useTheme } from "../../src/theme/ThemeContext";
import type { ThemeColors } from "../../src/theme/theme";

const TRADE_LABEL: Record<string, string> = {
  plumbing: "Plumbing",
  electrical: "Electrical",
  carpentry: "Carpentry",
  cleaning: "Cleaning",
};

export default function DevScreen() {
  const { accessToken } = useAuth();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const s = useMemo(() => makeStyles(colors), [colors]);

  const [taskers, setTaskers] = useState<PendingTasker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError("");
    try {
      const data = await devApi.listPending(accessToken);
      setTaskers(data);
    } catch {
      setError("Failed to load pending taskers.");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = (item: PendingTasker) => {
    Alert.alert(
      "Approve Tasker",
      `Approve ${item.name} as a ${TRADE_LABEL[item.trade] ?? item.trade}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Approve",
          style: "default",
          onPress: async () => {
            try {
              await devApi.approve(item.id, accessToken!);
              setTaskers((prev) => prev.filter((t) => t.id !== item.id));
            } catch {
              Alert.alert("Error", "Could not approve tasker.");
            }
          },
        },
      ],
    );
  };

  const handleReject = (item: PendingTasker) => {
    Alert.alert(
      "Reject Tasker",
      `Reject ${item.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            try {
              await devApi.reject(item.id, "", accessToken!);
              setTaskers((prev) => prev.filter((t) => t.id !== item.id));
            } catch {
              Alert.alert("Error", "Could not reject tasker.");
            }
          },
        },
      ],
    );
  };

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitle}>Tasker Applications</Text>
        <Text style={s.headerSub}>
          {loading ? "" : `${taskers.length} pending`}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      ) : error ? (
        <View style={s.center}>
          <Text style={s.errorText}>{error}</Text>
          <Pressable style={s.retryBtn} onPress={load}>
            <Text style={s.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={taskers}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={s.list}
          ListEmptyComponent={
            <View style={s.center}>
              <Text style={s.emptyIcon}>✅</Text>
              <Text style={s.emptyText}>No pending applications</Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={s.card}>
              <View style={s.cardTop}>
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={s.info}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={s.phone}>{item.phone}</Text>
                  <Text style={s.trade}>{TRADE_LABEL[item.trade] ?? item.trade}</Text>
                </View>
              </View>

              {item.area ? (
                <Text style={s.detail}>📍 {item.area}</Text>
              ) : null}
              <Text style={s.detail}>
                💰 EGP {item.price_min} – {item.price_max}
              </Text>
              {item.bio ? (
                <Text style={s.bio}>{item.bio}</Text>
              ) : null}

              <View style={s.actions}>
                <Pressable style={s.approveBtn} onPress={() => handleApprove(item)}>
                  <Text style={s.approveTxt}>Approve</Text>
                </Pressable>
                <Pressable style={s.rejectBtn} onPress={() => handleReject(item)}>
                  <Text style={s.rejectTxt}>Reject</Text>
                </Pressable>
              </View>
            </View>
          )}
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
    headerTitle: { fontSize: 24, fontWeight: "700", color: c.text },
    headerSub: { fontSize: 13, color: c.textMuted, marginTop: 2 },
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
    cardTop: { flexDirection: "row", gap: 12, marginBottom: 12 },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarText: { color: "#fff", fontSize: 18, fontWeight: "700" },
    info: { flex: 1, justifyContent: "center" },
    name: { fontSize: 16, fontWeight: "700", color: c.text },
    phone: { fontSize: 13, color: c.textSecondary, marginTop: 2 },
    trade: { fontSize: 13, color: c.primary, marginTop: 2, fontWeight: "600" },
    detail: { fontSize: 13, color: c.textSecondary, marginBottom: 4 },
    bio: {
      fontSize: 13,
      color: c.textMuted,
      marginTop: 6,
      lineHeight: 18,
      fontStyle: "italic",
    },
    actions: { flexDirection: "row", gap: 10, marginTop: 14 },
    approveBtn: {
      flex: 1,
      backgroundColor: "#388E3C",
      borderRadius: 10,
      paddingVertical: 11,
      alignItems: "center",
    },
    approveTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },
    rejectBtn: {
      flex: 1,
      borderWidth: 1.5,
      borderColor: c.danger,
      borderRadius: 10,
      paddingVertical: 11,
      alignItems: "center",
    },
    rejectTxt: { color: c.danger, fontWeight: "700", fontSize: 14 },
    center: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 80 },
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
