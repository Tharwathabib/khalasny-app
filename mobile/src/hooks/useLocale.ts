import { useTranslation } from "react-i18next";

import { applyRTL, type Locale } from "../i18n";

export function useLocale() {
  const { i18n } = useTranslation();

  function changeLocale(locale: Locale) {
    i18n.changeLanguage(locale);
    applyRTL(locale);
  }

  return {
    locale: i18n.language as Locale,
    isRTL: i18n.language === "ar",
    changeLocale,
  };
}
