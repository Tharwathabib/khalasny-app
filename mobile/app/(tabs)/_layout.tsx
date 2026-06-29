import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";

export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" options={{ title: t("home.title") }} />
      <Tabs.Screen name="bookings" options={{ title: t("booking.title") }} />
    </Tabs>
  );
}
