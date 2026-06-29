import * as SecureStore from "expo-secure-store";

const KEYS = {
  ACCESS: "khalasny_access",
  REFRESH: "khalasny_refresh",
} as const;

export const storage = {
  saveTokens: async (access: string, refresh: string) => {
    await SecureStore.setItemAsync(KEYS.ACCESS, access);
    await SecureStore.setItemAsync(KEYS.REFRESH, refresh);
  },
  getAccessToken: () => SecureStore.getItemAsync(KEYS.ACCESS),
  getRefreshToken: () => SecureStore.getItemAsync(KEYS.REFRESH),
  clearTokens: async () => {
    await SecureStore.deleteItemAsync(KEYS.ACCESS);
    await SecureStore.deleteItemAsync(KEYS.REFRESH);
  },
};
