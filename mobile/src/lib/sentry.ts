import * as Sentry from "@sentry/react-native";
import Constants from "expo-constants";

const dsn = (Constants.expoConfig?.extra?.sentryDsn as string | undefined) ?? "";

if (dsn) {
  Sentry.init({
    dsn,
    environment: __DEV__ ? "development" : "production",
    tracesSampleRate: __DEV__ ? 0 : 0.2,
    enableNativeNagger: false,
  });
}

export { Sentry };
