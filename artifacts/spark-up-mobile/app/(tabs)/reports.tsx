import React from "react";
import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useListImpactReports } from "@workspace/api-client-react";
import { EmptyState, ErrorState, LoadingState, PageTitle, Screen, Surface } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

export default function ReportsScreen() {
  const colors = useColors();
  const { t, language } = useLanguage();
  const query = useListImpactReports();
  const openReport = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(t("tryAgain"));
    }
  };
  return (
    <Screen>
      <PageTitle eyebrow={t("reports")} title={t("reports")} subtitle={t("reportsIntro")} />
      {query.isLoading ? <LoadingState /> : query.isError || !query.data ? (
        <ErrorState error={query.error} message={t("serverError")} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? <EmptyState title={t("emptyReports")} icon="bar-chart-2" /> : (
        <View style={styles.list}>
          {query.data.map((report) => (
            <Surface key={report.id} style={styles.card}>
              <View style={[styles.icon, { backgroundColor: colors.accent }]}><Feather name="file-text" size={18} color={colors.foreground} /></View>
              <Text style={[styles.title, { color: colors.foreground }]}>{report.title}</Text>
              <View style={styles.metaRow}>
                <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("period")}: {report.period}</Text>
                <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("published")}: {new Date(report.publishedAt).toLocaleDateString(language === "ky" ? "ky-KG" : "ru-RU")}</Text>
              </View>
              <Text style={[styles.body, { color: colors.mutedForeground }]}>{report.summary}</Text>
              {report.totalRaisedKgs !== null || report.totalSpentKgs !== null ? (
                <View style={styles.finance}>
                  {report.totalRaisedKgs !== null ? <Text style={[styles.meta, { color: colors.foreground }]}>{t("raised")}: {report.totalRaisedKgs.toLocaleString()} KGS</Text> : null}
                  {report.totalSpentKgs !== null ? <Text style={[styles.meta, { color: colors.foreground }]}>{t("spent")}: {report.totalSpentKgs.toLocaleString()} KGS</Text> : null}
                </View>
              ) : null}
              {report.reportUrl ? (
                <Pressable accessibilityRole="button" onPress={() => void openReport(report.reportUrl!)} style={({ pressed }) => [styles.open, { backgroundColor: colors.primary, opacity: pressed ? 0.75 : 1 }]}>
                  <Text style={[styles.openText, { color: colors.primaryForeground }]}>{t("openDocument")}</Text>
                  <Feather name="external-link" size={15} color={colors.primaryForeground} />
                </Pressable>
              ) : null}
            </Surface>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: { gap: 12 },
  icon: { width: 38, height: 38, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, lineHeight: 24, fontFamily: "Manrope_700Bold" },
  metaRow: { gap: 4 },
  meta: { fontSize: 12, lineHeight: 18, fontFamily: "DM_Sans_500Medium" },
  body: { fontSize: 14, lineHeight: 21, fontFamily: "DM_Sans_400Regular" },
  finance: { gap: 5 },
  open: { minHeight: 48, borderRadius: 15, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  openText: { fontSize: 14, fontFamily: "DM_Sans_700Bold" },
});
