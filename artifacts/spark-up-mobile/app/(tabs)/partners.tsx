import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useListPartners } from "@workspace/api-client-react";
import { EmptyState, ErrorState, LoadingState, PageTitle, Screen, Surface } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

export default function PartnersScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const query = useListPartners();
  return (
    <Screen>
      <PageTitle eyebrow={t("partners")} title={t("partners")} subtitle={t("partnersIntro")} />
      {query.isLoading ? <LoadingState /> : query.isError || !query.data ? (
        <ErrorState error={query.error} message={t("serverError")} onRetry={() => void query.refetch()} />
      ) : query.data.length === 0 ? <EmptyState title={t("emptyPartners")} icon="users" /> : (
        <View style={styles.list}>
          {query.data.map((partner) => (
            <Surface key={partner.id} style={styles.card}>
              <View style={[styles.mark, { backgroundColor: colors.accent }]}><Feather name="heart" size={17} color={colors.foreground} /></View>
              <View style={styles.copy}>
                <Text style={[styles.title, { color: colors.foreground }]}>{partner.name}</Text>
                <Text style={[styles.category, { color: colors.mutedForeground }]}>{partner.category}</Text>
                <Text style={[styles.body, { color: colors.mutedForeground }]}>{partner.description}</Text>
                {partner.websiteUrl ? <Text selectable style={[styles.site, { color: colors.foreground }]}>{partner.websiteUrl}</Text> : null}
              </View>
            </Surface>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: { flexDirection: "row", alignItems: "flex-start", gap: 13 },
  mark: { width: 40, height: 40, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  copy: { flex: 1, gap: 6 },
  title: { fontSize: 17, fontFamily: "Manrope_700Bold" },
  category: { fontSize: 12, fontFamily: "DM_Sans_700Bold", textTransform: "uppercase", letterSpacing: 0.7 },
  body: { fontSize: 14, lineHeight: 21, fontFamily: "DM_Sans_400Regular" },
  site: { fontSize: 13, fontFamily: "DM_Sans_700Bold" },
});
