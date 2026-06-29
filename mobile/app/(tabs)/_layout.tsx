import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function tabIcon(focused: boolean, name: IoniconName, outlineName: IoniconName) {
  return <Ionicons name={focused ? name : outlineName} size={24} color={focused ? "#1976D2" : "#9E9E9E"} />;
}

export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#1976D2",
        tabBarInactiveTintColor: "#9E9E9E",
        tabBarStyle: { borderTopWidth: 1, borderTopColor: "#eee" },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("home.title"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "search", "search-outline"),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: t("booking.title"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "calendar", "calendar-outline"),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("settings.title"),
          tabBarIcon: ({ focused }) => tabIcon(focused, "person", "person-outline"),
        }}
      />
    </Tabs>
  );
}
