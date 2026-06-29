import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { I18nManager } from "react-native";

import ar from "./ar.json";
import en from "./en.json";

export type Locale = "ar" | "en";

const deviceLocale = getLocales()[0]?.languageCode ?? "ar";
const defaultLocale: Locale = deviceLocale.startsWith("ar") ? "ar" : "en";

// Apply RTL immediately at startup before any render
applyRTL(defaultLocale);

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: defaultLocale,
  fallbackLng: "ar",
  interpolation: { escapeValue: false },
});

export function applyRTL(locale: Locale) {
  const isRTL = locale === "ar";
  I18nManager.allowRTL(isRTL);
  I18nManager.forceRTL(isRTL);
}

export default i18n;
