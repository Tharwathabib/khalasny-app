import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../src/contexts/AuthContext";
import { useTheme } from "../../src/theme/ThemeContext";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function tabIcon(
  focused: boolean,
  name: IoniconName,
  outlineName: IoniconName,
  activeColor: string,
  inactiveColor: string,
) {
  return (
    <Ionicons
      name={focused ? name : outlineName}
      size={24}
      color={focused ? activeColor : inactiveColor}
    />
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { colors } = useTheme();
  const isDev = user?.is_dev === true;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("home.title"),
          tabBarIcon: ({ focused }) =>
            tabIcon(focused, "search", "search-outline", colors.primary, colors.tabInactive),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: t("booking.title"),
          tabBarIcon: ({ focused }) =>
            tabIcon(focused, "calendar", "calendar-outline", colors.primary, colors.tabInactive),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("settings.title"),
          tabBarIcon: ({ focused }) =>
            tabIcon(focused, "person", "person-outline", colors.primary, colors.tabInactive),
        }}
      />
      <Tabs.Screen
        name="dev"
        options={{
          title: "Applications",
          href: isDev ? undefined : null,
          tabBarIcon: ({ focused }) =>
            tabIcon(focused, "shield", "shield-outline", colors.primary, colors.tabInactive),
        }}
      />
    </Tabs>
  );
}
