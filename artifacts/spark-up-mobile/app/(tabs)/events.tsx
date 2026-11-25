import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useListEvents } from "@workspace/api-client-react";
import { EmptyState, ErrorState, LoadingState, PageTitle, Screen, StatusBadge, Surface, TextField } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

function eventDate(date: Date | string, language: "ru" | "ky") {
  return new Date(date).toLocaleDateString(language === "ky" ? "ky-KG" : "ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EventsScreen() {
  const colors = useColors();
  const { t, language } = useLanguage();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const query = useListEvents(
    { q: search.trim() || undefined, limit: 40 },
    { query: { staleTime: 30_000 } },
  );

  return (
    <Screen>
      <PageTitle eyebrow={t("events")} title={t("events")} subtitle={t("eventsIntro")} />
      <TextField
        label={t("searchEvents")}
        value={search}
        onChangeText={setSearch}
        placeholder={t("searchEvents")}
        testID="event-search"
      />
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError || !query.data ? (
        <ErrorState error={query.error} message={t("serverError")} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? (
        <EmptyState title={t("noEvents")} icon="calendar" />
      ) : (
        <View style={styles.list}>
          {query.data.map((event) => (
            <Pressable
              key={event.id}
              testID={`event-${event.id}`}
              onPress={() =>
                router.push({
                  pathname: "/events/[eventId]",
                  params: { eventId: String(event.id) },
                })
              }
              style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1 })}
            >
              <Surface style={styles.eventCard}>
                <View style={styles.eventTop}>
                  <StatusBadge label={event.category} />
                  <Feather name="arrow-up-right" size={18} color={colors.mutedForeground} />
                </View>
                <Text style={[styles.eventTitle, { color: colors.foreground }]}>{event.title}</Text>
                <Text style={[styles.eventDescription, { color: colors.mutedForeground }]} numberOfLines={3}>
                  {event.description}
                </Text>
                <View style={styles.eventFooter}>
                  <View style={styles.metaRow}>
                    <Feather name="calendar" size={14} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                      {eventDate(event.startsAt, language)}
                    </Text>
                  </View>
                  {event.location ? (
                    <View style={styles.metaRow}>
                      <Feather name="map-pin" size={14} color={colors.mutedForeground} />
                      <Text style={[styles.metaText, { color: colors.mutedForeground }]} numberOfLines={1}>
                        {event.location}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </Surface>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  eventCard: { gap: 12 },
  eventTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eventTitle: { fontSize: 18, lineHeight: 24, fontFamily: "Manrope_700Bold" },
  eventDescription: { fontSize: 14, lineHeight: 21, fontFamily: "DM_Sans_400Regular" },
  eventFooter: { gap: 7, paddingTop: 4 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaText: { fontSize: 12, fontFamily: "DM_Sans_500Medium", flexShrink: 1 },
});
