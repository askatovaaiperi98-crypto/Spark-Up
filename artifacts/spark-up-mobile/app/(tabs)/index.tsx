import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useGetDashboardSummary, useGetMyProfile, useListMyNotifications } from "@workspace/api-client-react";
import { AppButton, EmptyState, ErrorState, LoadingState, PageTitle, Screen, SectionTitle, StatusBadge, Surface } from "@/components/AppUI";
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
  const summary = useGetDashboardSummary();
  const profile = useGetMyProfile();
  const notifications = useListMyNotifications();

  if (summary.isLoading || profile.isLoading) return <Screen><LoadingState /></Screen>;
  if (summary.isError || profile.isError || !summary.data || !profile.data) {
    return (
      <Screen>
        <ErrorState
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

  return (
    <Screen>
      <View style={styles.topRow}>
        <View>
          <Text style={[styles.welcome, { color: colors.mutedForeground }]}>{t("hello")}</Text>
          <Text style={[styles.name, { color: colors.foreground }]}>{firstName}</Text>
        </View>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
            {firstName.slice(0, 1).toUpperCase()}
          </Text>
        </View>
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
          <Text style={[styles.eventMeta, { color: colors.mutedForeground }]}>{t("serverError")}</Text>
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
    </Screen>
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
});
