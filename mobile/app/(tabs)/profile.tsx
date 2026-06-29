import { useTranslation } from "react-i18next";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "../../src/contexts/AuthContext";
import { useLocale } from "../../src/hooks/useLocale";

function Row({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      {value ? <Text style={s.rowValue}>{value}</Text> : null}
    </View>
  );
}

export default function ProfileScreen() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { locale, changeLocale } = useLocale();

  function confirmLogout() {
    Alert.alert(t("common.confirm"), "Sign out?", [
      { text: t("common.no"), style: "cancel" },
      {
        text: t("common.yes"),
        style: "destructive",
        onPress: logout,
      },
    ]);
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <View style={s.header}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>
            {user?.name?.charAt(0).toUpperCase() ?? "?"}
          </Text>
        </View>
        <Text style={s.name}>{user?.name ?? "—"}</Text>
        <Text style={s.phone}>{user?.phone ?? ""}</Text>
        <View style={s.roleBadge}>
          <Text style={s.roleText}>
            {user?.role === "tasker"
              ? t("auth.roleTasker")
              : t("auth.roleCustomer")}
          </Text>
        </View>
      </View>

      {/* Account info */}
      <View style={s.section}>
        <Row label={t("auth.nameLabel")} value={user?.name} />
        <Row label={t("auth.phoneLabel")} value={user?.phone} />
      </View>

      {/* Language */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>{t("settings.language")}</Text>
        <View style={s.langRow}>
          {(["ar", "en"] as const).map((lang) => (
            <Pressable
              key={lang}
              style={[s.langBtn, locale === lang && s.langBtnActive]}
              onPress={() => changeLocale(lang)}
            >
              <Text
                style={[s.langBtnText, locale === lang && s.langBtnTextActive]}
              >
                {lang === "ar" ? t("settings.arabic") : t("settings.english")}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Logout */}
      <Pressable style={s.logoutBtn} onPress={confirmLogout}>
        <Text style={s.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7fa" },
  content: { paddingBottom: 48 },
  header: {
    backgroundColor: "#fff",
    alignItems: "center",
    paddingTop: 64,
    paddingBottom: 28,
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#1976D2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarText: { color: "#fff", fontSize: 32, fontWeight: "700" },
  name: { fontSize: 22, fontWeight: "700", color: "#111" },
  phone: { fontSize: 14, color: "#888", marginTop: 4 },
  roleBadge: {
    marginTop: 8,
    backgroundColor: "#E3F2FD",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  roleText: { color: "#1976D2", fontSize: 13, fontWeight: "600" },
  section: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#444",
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  rowLabel: { fontSize: 14, color: "#888" },
  rowValue: { fontSize: 14, color: "#111", fontWeight: "500" },
  langRow: { flexDirection: "row", gap: 12 },
  langBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  langBtnActive: { borderColor: "#1976D2", backgroundColor: "#E3F2FD" },
  langBtnText: { fontSize: 14, color: "#555", fontWeight: "500" },
  langBtnTextActive: { color: "#1976D2", fontWeight: "700" },
  logoutBtn: {
    marginHorizontal: 16,
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: "#d32f2f",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  logoutText: { color: "#d32f2f", fontSize: 16, fontWeight: "600" },
});
