import React, { useEffect } from "react";
import { Appearance, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useUser } from "@clerk/expo";
import { Feather } from "@expo/vector-icons";
import { useGetDashboardSummary, useGetMyProfile, useListMyNotifications } from "@workspace/api-client-react";
import { apiErrorMessage, AppButton, EmptyState, ErrorState, LoadingState, PageTitle, Screen, SectionTitle, StatusBadge, Surface } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

function dateLabel(date: Date | string, language: "ru" | "ky") {
  return new Date(date).toLocaleDateString(language === "ky" ? "ky-KG" : "ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function DashboardScreen() {
  const colors = useColors();
  const { t, language } = useLanguage();
  const router = useRouter();
  const { user } = useUser();
  const summary = useGetDashboardSummary();
  const profile = useGetMyProfile();
  const notifications = useListMyNotifications();

  useEffect(() => {
    if (profile.data?.theme) Appearance.setColorScheme(profile.data.theme);
  }, [profile.data?.theme]);

  if (summary.isLoading || profile.isLoading) return <Screen><LoadingState /></Screen>;
  if (summary.isError || profile.isError || !summary.data || !profile.data) {
    return (
      <Screen>
        <ErrorState
          error={summary.error ?? profile.error}
          message={t("serverError")}
          onRetry={() => {
            void summary.refetch();
            void profile.refetch();
          }}
        />
      </Screen>
    );
  }

  const firstName = profile.data.displayName.trim().split(/\s+/)[0] || t("profile");
  const initials = profile.data.displayName.trim().split(/\s+/).slice(0, 2).map((part) => part.slice(0, 1)).join("").toUpperCase() || "?";

  return (
    <Screen>
      <View style={styles.topRow}>
        <View>
          <Text style={[styles.welcome, { color: colors.mutedForeground }]}>{t("hello")}</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{firstName}</Text>
        </View>
        {user?.imageUrl ? <Image source={{ uri: user.imageUrl }} style={styles.avatar} /> : (
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>{initials}</Text>
          </View>
        )}
      </View>
      <PageTitle title={t("yourJourney")} />
      <View style={styles.statsRow}>
        <StatCard label={t("approvedHours")} value={summary.data.approvedVolunteerHours} icon="clock" />
        <StatCard label={t("pendingHours")} value={summary.data.pendingVolunteerHours} icon="clock" />
      </View>
      <Surface style={styles.registrationCard}>
        <View style={styles.sectionHeader}>
          <SectionTitle title={t("upcoming")} trailing={String(summary.data.upcomingRegistrations)} />
          <Feather name="calendar" size={18} color={colors.foreground} />
        </View>
        {summary.data.nextEvent ? (
          <Pressable
            testID="dashboard-next-event"
            onPress={() =>
              router.push({
                pathname: "/events/[eventId]",
                params: { eventId: String(summary.data.nextEvent?.id) },
              })
            }
            style={({ pressed }) => [styles.nextEvent, { opacity: pressed ? 0.78 : 1 }]}
          >
            <StatusBadge label={summary.data.nextEvent.category} />
            <Text style={[styles.eventTitle, { color: colors.foreground }]}>{summary.data.nextEvent.title}</Text>
            <Text style={[styles.eventMeta, { color: colors.mutedForeground }]}>
              {dateLabel(summary.data.nextEvent.startsAt, language)}
            </Text>
            {summary.data.nextEvent.location ? (
              <Text style={[styles.eventMeta, { color: colors.mutedForeground }]}>
                {summary.data.nextEvent.location}
              </Text>
            ) : null}
          </Pressable>
        ) : (
          <EmptyState title={t("noUpcoming")} icon="calendar" />
        )}
        <AppButton label={t("exploreEvents")} onPress={() => router.push("/(tabs)/events")} secondary />
      </Surface>
      <Surface style={styles.notificationCard}>
        <SectionTitle
          title={t("notifications")}
          trailing={summary.data.unreadNotifications ? String(summary.data.unreadNotifications) : undefined}
        />
        {notifications.isLoading ? (
          <LoadingState />
        ) : notifications.isError ? (
          <View style={styles.notificationError}>
            <Text style={[styles.eventMeta, { color: colors.mutedForeground }]}>{apiErrorMessage(notifications.error, t)}</Text>
            <Pressable onPress={() => void notifications.refetch()} accessibilityRole="button">
              <Text style={[styles.notificationTitle, { color: colors.foreground }]}>{t("retry")}</Text>
            </Pressable>
          </View>
        ) : (notifications.data ?? []).length === 0 ? (
          <Text style={[styles.eventMeta, { color: colors.mutedForeground }]}>{t("notificationsEmpty")}</Text>
        ) : (
          (notifications.data ?? []).slice(0, 2).map((notification) => (
            <View key={notification.id} style={styles.notificationItem}>
              <View style={[styles.notificationDot, { backgroundColor: colors.primary }]} />
              <View style={styles.notificationCopy}>
                <Text style={[styles.notificationTitle, { color: colors.foreground }]}>{notification.title}</Text>
                <Text style={[styles.eventMeta, { color: colors.mutedForeground }]} numberOfLines={2}>
                  {notification.message}
                </Text>
              </View>
            </View>
          ))
        )}
      </Surface>
      <View style={styles.menuHeader}><SectionTitle title={t("yourJourney")} /></View>
      <View style={styles.quickLinks}>
        <QuickLink label={t("projects")} icon="heart" onPress={() => router.push("/(tabs)/projects")} />
        <QuickLink label={t("partners")} icon="users" onPress={() => router.push("/(tabs)/partners")} />
        <QuickLink label={t("reports")} icon="bar-chart-2" onPress={() => router.push("/(tabs)/reports")} />
        <QuickLink label={t("contact")} icon="message-circle" onPress={() => router.push("/(tabs)/contact")} />
      </View>
    </Screen>
  );
}

function QuickLink({ label, icon, onPress }: { label: string; icon: React.ComponentProps<typeof Feather>["name"]; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.quickLink, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.75 : 1 }]}>
      <View style={[styles.quickIcon, { backgroundColor: colors.accent }]}><Feather name={icon} size={17} color={colors.foreground} /></View>
      <Text style={[styles.quickLabel, { color: colors.foreground }]}>{label}</Text>
      <Feather name="arrow-up-right" size={15} color={colors.mutedForeground} />
    </Pressable>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ComponentProps<typeof Feather>["name"] }) {
  const colors = useColors();
  return (
    <Surface style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: colors.accent }]}>
        <Feather name={icon} size={16} color={colors.foreground} />
      </View>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value.toLocaleString()}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: -8 },
  welcome: { fontSize: 13, fontFamily: "DM_Sans_500Medium" },
  name: { marginTop: 3, fontSize: 24, fontFamily: "Manrope_800ExtraBold" },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 18, fontFamily: "Manrope_800ExtraBold" },
  statsRow: { flexDirection: "row", gap: 12 },
  statCard: { flex: 1, minHeight: 130, justifyContent: "space-between" },
  statIcon: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 28, fontFamily: "Manrope_800ExtraBold" },
  statLabel: { fontSize: 12, lineHeight: 17, fontFamily: "DM_Sans_500Medium" },
  registrationCard: { gap: 16 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  nextEvent: { gap: 8, paddingVertical: 4 },
  eventTitle: { fontSize: 17, lineHeight: 22, fontFamily: "Manrope_700Bold" },
  eventMeta: { fontSize: 13, lineHeight: 19, fontFamily: "DM_Sans_400Regular" },
  notificationCard: { gap: 14 },
  notificationItem: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  notificationDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  notificationCopy: { flex: 1, gap: 3 },
  notificationTitle: { fontSize: 14, fontFamily: "DM_Sans_700Bold" },
  notificationError: { gap: 8 },
  menuHeader: { marginTop: 3 },
  quickLinks: { gap: 9 },
  quickLink: { minHeight: 62, borderWidth: 1, borderRadius: 18, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", gap: 12 },
  quickIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  quickLabel: { flex: 1, fontSize: 14, fontFamily: "DM_Sans_700Bold" },
  avatarImage: { width: 44, height: 44, borderRadius: 22 },
});
