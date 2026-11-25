import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useListProjects } from "@workspace/api-client-react";
import { EmptyState, ErrorState, LoadingState, PageTitle, Screen, StatusBadge, Surface } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

export default function ProjectsScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const query = useListProjects();
  return (
    <Screen>
      <PageTitle eyebrow={t("projects")} title={t("projects")} subtitle={t("projectsIntro")} />
      {query.isLoading ? <LoadingState /> : query.isError || !query.data ? (
        <ErrorState error={query.error} message={t("serverError")} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? <EmptyState title={t("noProjects")} icon="heart" /> : (
        <View style={styles.list}>
          {query.data.map((project) => (
            <Surface key={project.id} style={styles.card}>
              <View style={styles.top}>
                <StatusBadge label={project.category} />
                <StatusBadge label={project.status === "active" ? t("activeProject") : t("completedProject")} tone={project.status === "active" ? "accent" : "muted"} />
              </View>
              <Text style={[styles.title, { color: colors.foreground }]}>{project.title}</Text>
              <Text style={[styles.body, { color: colors.mutedForeground }]}>{project.summary}</Text>
              <View style={styles.impact}>
                <View style={styles.impactCell}><Feather name="users" size={15} color={colors.mutedForeground} /><Text style={[styles.meta, { color: colors.foreground }]}>{project.peopleHelped} · {t("peopleHelped")}</Text></View>
                <View style={styles.impactCell}><Feather name="heart" size={15} color={colors.mutedForeground} /><Text style={[styles.meta, { color: colors.foreground }]}>{project.animalsHelped} · {t("animalsHelped")}</Text></View>
              </View>
              {project.targetAmountKgs !== null ? (
                <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("raised")}: {(project.raisedAmountKgs ?? 0).toLocaleString()} / {project.targetAmountKgs.toLocaleString()} KGS</Text>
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
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { fontSize: 19, lineHeight: 25, fontFamily: "Manrope_700Bold" },
  body: { fontSize: 14, lineHeight: 21, fontFamily: "DM_Sans_400Regular" },
  impact: { gap: 9, paddingTop: 5 },
  impactCell: { flexDirection: "row", gap: 8, alignItems: "center" },
  meta: { fontSize: 12, fontFamily: "DM_Sans_500Medium" },
});
