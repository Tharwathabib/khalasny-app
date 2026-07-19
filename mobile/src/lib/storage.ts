import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEYS = {
  ACCESS: "khalasny_access",
  REFRESH: "khalasny_refresh",
  THEME: "khalasny_theme",
} as const;

const get = (key: string): Promise<string | null> => {
  if (Platform.OS === "web") return Promise.resolve(localStorage.getItem(key));
  return SecureStore.getItemAsync(key);
};

const set = (key: string, value: string): Promise<void> => {
  if (Platform.OS === "web") {
    localStorage.setItem(key, value);
    return Promise.resolve();
  }
  return SecureStore.setItemAsync(key, value);
};

const remove = (key: string): Promise<void> => {
  if (Platform.OS === "web") {
    localStorage.removeItem(key);
    return Promise.resolve();
  }
  return SecureStore.deleteItemAsync(key);
};

export const storage = {
  saveTokens: (access: string, refresh: string) =>
    Promise.all([set(KEYS.ACCESS, access), set(KEYS.REFRESH, refresh)]).then(() => undefined),
  getAccessToken: () => get(KEYS.ACCESS),
  getRefreshToken: () => get(KEYS.REFRESH),
  clearTokens: () =>
    Promise.all([remove(KEYS.ACCESS), remove(KEYS.REFRESH)]).then(() => undefined),
  getTheme: () => get(KEYS.THEME),
  saveTheme: (value: string) => set(KEYS.THEME, value),
};
