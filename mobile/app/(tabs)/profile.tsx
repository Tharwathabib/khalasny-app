import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/contexts/AuthContext";
import { useLocale } from "../../src/hooks/useLocale";
import { useTheme } from "../../src/theme/ThemeContext";
import type { ThemeColors } from "../../src/theme/theme";

function Row({ label, value, s }: { label: string; value?: string; s: Styles }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      {value ? <Text style={s.rowValue}>{value}</Text> : null}
    </View>
  );
}

function LinkRow({ label, onPress, s }: { label: string; onPress: () => void; s: Styles }) {
  return (
    <Pressable style={s.row} onPress={onPress}>
      <Text style={s.linkLabel}>{label}</Text>
      <Text style={s.linkArrow}>›</Text>
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const { locale, changeLocale } = useLocale();
  const { colors, isDark, setDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isAr = i18n.language === "ar";

  const s = useMemo(() => makeStyles(colors), [colors]);

  const [confirmingLogout, setConfirmingLogout] = useState(false);

  return (
    <ScrollView
      style={s.container}
      contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}
    >
      {/* Header */}
      <View style={[s.header, { paddingTop: insets.top + 24 }]}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>
            {user?.name?.charAt(0).toUpperCase() ?? "?"}
          </Text>
        </View>
        <Text style={s.name}>{user?.name ?? "—"}</Text>
        <Text style={s.phone}>{user?.phone ?? ""}</Text>
        <View style={s.roleBadge}>
          <Text style={s.roleText}>
            {user?.role === "tasker" ? t("auth.roleTasker") : t("auth.roleCustomer")}
          </Text>
        </View>
      </View>

      {/* Account info */}
      <View style={s.section}>
        <Row label={t("auth.nameLabel")} value={user?.name} s={s} />
        <Row label={t("auth.phoneLabel")} value={user?.phone} s={s} />
      </View>

      {/* Appearance */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>{t("settings.appearance")}</Text>
        <View style={s.toggleRow}>
          <Text style={s.toggleLabel}>{t("settings.darkMode")}</Text>
          <Switch
            value={isDark}
            onValueChange={setDark}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            thumbColor="#ffffff"
            ios_backgroundColor={colors.borderStrong}
          />
        </View>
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
              <Text style={[s.langBtnText, locale === lang && s.langBtnTextActive]}>
                {lang === "ar" ? t("settings.arabic") : t("settings.english")}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Legal */}
      <View style={s.section}>
        <Text style={s.sectionTitle}>{isAr ? "قانوني" : "Legal"}</Text>
        <LinkRow
          label={isAr ? "سياسة الخصوصية" : "Privacy Policy"}
          onPress={() => router.push("/legal/privacy")}
          s={s}
        />
        <LinkRow
          label={isAr ? "شروط الاستخدام" : "Terms of Use"}
          onPress={() => router.push("/legal/terms")}
          s={s}
        />
      </View>

      {/* Logout */}
      {confirmingLogout ? (
        <View style={[s.section, { gap: 10 }]}>
          <Text style={s.sectionTitle}>
            {isAr ? "تأكيد تسجيل الخروج؟" : "Sign out?"}
          </Text>
          <View style={s.langRow}>
            <Pressable
              style={[s.langBtn, s.langBtnActive, { flex: 1 }]}
              onPress={logout}
            >
              <Text style={[s.langBtnText, s.langBtnTextActive]}>{t("common.yes")}</Text>
            </Pressable>
            <Pressable
              style={[s.langBtn, { flex: 1 }]}
              onPress={() => setConfirmingLogout(false)}
            >
              <Text style={s.langBtnText}>{t("common.no")}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable style={s.logoutBtn} onPress={() => setConfirmingLogout(true)}>
          <Text style={s.logoutText}>{isAr ? "تسجيل الخروج" : "Sign out"}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

type Styles = ReturnType<typeof makeStyles>;

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: {},
    header: {
      backgroundColor: c.surface,
      alignItems: "center",
      paddingBottom: 28,
      marginBottom: 16,
    },
    avatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: c.primary,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 12,
    },
    avatarText: { color: "#fff", fontSize: 32, fontWeight: "700" },
    name: { fontSize: 22, fontWeight: "700", color: c.text },
    phone: { fontSize: 14, color: c.textMuted, marginTop: 4 },
    roleBadge: {
      marginTop: 8,
      backgroundColor: c.primarySoft,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 4,
    },
    roleText: { color: c.primary, fontSize: 13, fontWeight: "600" },
    section: {
      backgroundColor: c.surface,
      marginHorizontal: 16,
      borderRadius: 14,
      padding: 16,
      marginBottom: 12,
    },
    sectionTitle: { fontSize: 14, fontWeight: "700", color: c.textSecondary, marginBottom: 12 },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    rowLabel: { fontSize: 14, color: c.textMuted },
    rowValue: { fontSize: 14, color: c.text, fontWeight: "500" },
    linkLabel: { fontSize: 14, color: c.primary },
    linkArrow: { fontSize: 18, color: c.borderStrong },
    toggleRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 4,
    },
    toggleLabel: { fontSize: 15, color: c.text, fontWeight: "500" },
    langRow: { flexDirection: "row", gap: 12 },
    langBtn: {
      flex: 1,
      borderWidth: 1,
      borderColor: c.borderStrong,
      borderRadius: 10,
      paddingVertical: 10,
      alignItems: "center",
    },
    langBtnActive: { borderColor: c.primary, backgroundColor: c.primarySoft },
    langBtnText: { fontSize: 14, color: c.textSecondary, fontWeight: "500" },
    langBtnTextActive: { color: c.primary, fontWeight: "700" },
    logoutBtn: {
      marginHorizontal: 16,
      marginTop: 8,
      borderWidth: 1.5,
      borderColor: c.danger,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: "center",
    },
    logoutText: { color: c.danger, fontSize: 16, fontWeight: "600" },
  });
