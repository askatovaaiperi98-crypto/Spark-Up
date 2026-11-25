import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useListMyVolunteerHours, useSubmitVolunteerHours } from "@workspace/api-client-react";
import { apiErrorMessage, AppButton, ErrorState, LoadingState, PageTitle, Screen, SectionTitle, StatusBadge, Surface, TextField, EmptyState } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

function statusCopy(status: "pending" | "approved" | "rejected", t: (key: "statusPending" | "statusApproved" | "statusRejected") => string) {
  if (status === "approved") return t("statusApproved");
  if (status === "rejected") return t("statusRejected");
  return t("statusPending");
}

export default function HoursScreen() {
  const colors = useColors();
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const hoursQuery = useListMyVolunteerHours();
  const submit = useSubmitVolunteerHours({ mutation: { onSuccess: () => queryClient.invalidateQueries() } });
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async () => {
    const hours = Number(amount.replace(",", "."));
    if (description.trim().length < 5 || !Number.isFinite(hours) || hours < 0.25 || hours > 24) {
      setMessage(t("invalidHours"));
      return;
    }
    setMessage("");
    try {
      await submit.mutateAsync({
        data: {
          eventId: null,
          description: description.trim(),
          hours,
          workedAt: new Date().toISOString(),
        },
      });
      setDescription("");
      setAmount("");
      setMessage(t("hoursSubmitted"));
    } catch (error) {
      setMessage(apiErrorMessage(error, t));
    }
  };

  return (
    <Screen keyboardAware>
      <PageTitle eyebrow={t("hours")} title={t("logHours")} subtitle={t("hoursIntro")} />
      <Surface style={styles.form}>
        <SectionTitle title={t("logHours")} />
        <TextField
          label={t("description")}
          value={description}
          onChangeText={setDescription}
          multiline
          testID="hours-description"
        />
        <TextField
          label={t("hoursAmount")}
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          placeholder="2.5"
          testID="hours-amount"
        />
        {message ? (
          <Text style={[styles.message, { color: message === t("hoursSubmitted") ? colors.foreground : colors.destructive }]}>
            {message}
          </Text>
        ) : null}
        <AppButton
          label={t("submitHours")}
          onPress={handleSubmit}
          loading={submit.isPending}
          disabled={!description.trim() || !amount.trim()}
          testID="hours-submit"
        />
      </Surface>
      <View style={styles.listHeading}>
        <SectionTitle title={t("hours")} />
      </View>
      {hoursQuery.isLoading ? (
        <LoadingState />
      ) : hoursQuery.isError || !hoursQuery.data ? (
        <ErrorState error={hoursQuery.error} message={t("serverError")} onRetry={() => void hoursQuery.refetch()} />
      ) : hoursQuery.data.length === 0 ? (
        <EmptyState title={t("hoursEmpty")} icon="clock" />
      ) : (
        <View style={styles.list}>
          {hoursQuery.data.map((record) => (
            <Surface key={record.id} style={styles.hourCard}>
              <View style={styles.hourTop}>
                <Text style={[styles.hourValue, { color: colors.foreground }]}>
                  {record.hours.toLocaleString(language === "ky" ? "ky-KG" : "ru-RU")} {t("hours")}
                </Text>
                <StatusBadge
                  label={statusCopy(record.status, t)}
                  tone={record.status === "rejected" ? "danger" : record.status === "pending" ? "muted" : "accent"}
                />
              </View>
              <Text style={[styles.description, { color: colors.mutedForeground }]}>{record.description}</Text>
              <Text style={[styles.date, { color: colors.mutedForeground }]}>
                {new Date(record.workedAt).toLocaleDateString(language === "ky" ? "ky-KG" : "ru-RU", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </Text>
              {record.reviewerNote ? (
                <Text style={[styles.note, { color: colors.foreground }]}>{record.reviewerNote}</Text>
              ) : null}
            </Surface>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  message: { fontSize: 13, lineHeight: 19, fontFamily: "DM_Sans_500Medium" },
  listHeading: { marginTop: 4 },
  list: { gap: 12 },
  hourCard: { gap: 10 },
  hourTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  hourValue: { fontSize: 16, fontFamily: "Manrope_700Bold" },
  description: { fontSize: 14, lineHeight: 21, fontFamily: "DM_Sans_400Regular" },
  date: { fontSize: 12, fontFamily: "DM_Sans_500Medium" },
  note: { fontSize: 13, lineHeight: 19, fontFamily: "DM_Sans_600SemiBold" },
});
