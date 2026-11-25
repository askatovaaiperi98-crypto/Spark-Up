import React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@clerk/expo";
import {
  useCancelEventRegistration,
  useGetEvent,
  useListMyRegistrations,
  useRegisterForEvent,
  getListMyRegistrationsQueryKey,
} from "@workspace/api-client-react";
import { apiErrorMessage, AppButton, EmptyState, ErrorState, LoadingState, PageTitle, Screen, StatusBadge, Surface } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";
import { useQueryClient } from "@tanstack/react-query";

function eventDate(date: Date | string, language: "ru" | "ky") {
  return new Date(date).toLocaleDateString(language === "ky" ? "ky-KG" : "ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EventDetailsScreen() {
  const colors = useColors();
  const { t, language } = useLanguage();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const params = useLocalSearchParams<{ eventId: string | string[] }>();
  const rawId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const eventId = Number(rawId);
  const eventQuery = useGetEvent(eventId, { query: { enabled: Number.isInteger(eventId) && eventId > 0 } });
  const registrations = useListMyRegistrations({ query: { enabled: Boolean(isSignedIn), queryKey: getListMyRegistrationsQueryKey() } });
  const refresh = () => queryClient.invalidateQueries();
  const register = useRegisterForEvent({ mutation: { onSuccess: refresh } });
  const cancel = useCancelEventRegistration({ mutation: { onSuccess: refresh } });

  if (!Number.isInteger(eventId) || eventId < 1) {
    return <Screen bottomSpace={28}><ErrorState message={t("notFound")} /></Screen>;
  }
  if (eventQuery.isLoading) return <Screen bottomSpace={28}><LoadingState /></Screen>;
  if (eventQuery.isError || !eventQuery.data) {
    return (
      <Screen bottomSpace={28}>
        <ErrorState error={eventQuery.error} message={t("serverError")} onRetry={() => void eventQuery.refetch()} />
      </Screen>
    );
  }

  const event = eventQuery.data;
  const hasRegistration = registrations.data?.some(
    (registration) => registration.event.id === event.id && registration.status === "registered",
  ) ?? false;
  const registrationPending = register.isPending || cancel.isPending;
  const eventUnavailable = event.status !== "upcoming" || event.registrationCount >= event.capacity;

  const handleRegistration = async () => {
    try {
      if (hasRegistration) {
        await cancel.mutateAsync({ eventId });
        Alert.alert(t("registrationCancelled"));
      } else {
        await register.mutateAsync({ eventId });
        Alert.alert(t("registrationDone"));
      }
    } catch (error) {
      Alert.alert(apiErrorMessage(error, t));
    }
  };

  return (
    <Screen bottomSpace={30}>
      <View style={styles.backRow}>
        <AppButton label={t("events")} secondary onPress={() => router.back()} />
      </View>
      <PageTitle eyebrow={t("eventDetails")} title={event.title} />
      <Surface style={styles.detailsCard}>
        <StatusBadge label={event.category} />
        <Text style={[styles.description, { color: colors.foreground }]}>{event.description}</Text>
        <InfoRow icon="calendar" label={eventDate(event.startsAt, language)} />
        {event.location ? <InfoRow icon="map-pin" label={event.location} /> : null}
        <InfoRow icon="users" label={`${t("capacity")}: ${event.registrationCount}/${event.capacity}`} />
      </Surface>
      {!isSignedIn ? (
        <Surface style={styles.signInCard}>
          <EmptyState title={t("signInToJoin")} icon="user" />
          <AppButton label={t("signIn")} onPress={() => router.push("/(auth)/sign-in")} />
        </Surface>
       ) : registrations.isError ? (
        <ErrorState error={registrations.error} message={t("serverError")} onRetry={() => void registrations.refetch()} />
      ) : eventUnavailable && !hasRegistration ? (
        <AppButton
          label={event.registrationCount >= event.capacity ? t("eventFull") : t("eventClosed")}
          onPress={() => undefined}
          disabled
        />
      ) : (
        <AppButton
          label={hasRegistration ? t("cancelRegistration") : t("register")}
          onPress={handleRegistration}
          loading={registrationPending}
          secondary={hasRegistration}
          testID="event-registration"
        />
      )}
    </Screen>
  );
}

function InfoRow({ icon, label }: { icon: React.ComponentProps<typeof Feather>["name"]; label: string }) {
  const colors = useColors();
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={16} color={colors.mutedForeground} />
      <Text style={[styles.infoText, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backRow: { alignSelf: "flex-start" },
  detailsCard: { gap: 16 },
  description: { fontSize: 15, lineHeight: 24, fontFamily: "DM_Sans_400Regular" },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  infoText: { flex: 1, fontSize: 14, fontFamily: "DM_Sans_500Medium" },
  signInCard: { gap: 12 },
});
