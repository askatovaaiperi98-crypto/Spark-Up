import React, { useEffect, useState } from "react";
import { Appearance, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useClerk, useUser } from "@clerk/expo";
import { useQueryClient } from "@tanstack/react-query";
import { useGetMyProfile, useListMyNotifications, useUpdateMyProfile } from "@workspace/api-client-react";
import { apiErrorMessage, AppButton, ErrorState, LoadingState, PageTitle, Screen, SectionTitle, Surface, TextField } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage, type Language } from "@/i18n/language";

type Theme = "light" | "dark";

export default function ProfileScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { user } = useUser();
  const profile = useGetMyProfile();
  const notifications = useListMyNotifications();

  if (profile.isLoading) return <Screen keyboardAware><LoadingState /></Screen>;
  if (profile.isError || !profile.data) {
    return <Screen keyboardAware><ErrorState error={profile.error} message={t("serverError")} onRetry={() => void profile.refetch()} /></Screen>;
  }

  return (
    <Screen keyboardAware>
      <PageTitle eyebrow={t("profile")} title={t("profile")} subtitle={t("profileIntro")} />
      <ProfileEditor
        key={profile.data.id}
        profile={profile.data}
        imageUrl={user?.imageUrl ?? null}
        notificationItems={notifications.data ?? []}
      notificationError={notifications.isError ? notifications.error : null}
      notificationLoading={notifications.isLoading}
      onNotificationRetry={() => void notifications.refetch()}
      />
    </Screen>
  );
}

function ProfileEditor({
  profile,
  imageUrl,
  notificationItems,
  notificationError,
  notificationLoading,
  onNotificationRetry,
}: {
  profile: {
    id: number;
    displayName: string;
    city: string | null;
    preferredLanguage: "ru" | "ky";
    theme: "light" | "dark";
    role: "volunteer" | "mentor" | "coordinator" | "moderator" | "administrator";
  };
  imageUrl: string | null;
  notificationItems: { id: number; title: string; message: string }[];
  notificationError: unknown;
  notificationLoading: boolean;
  onNotificationRetry: () => void;
}) {
  const colors = useColors();
  const { language, setLanguage, t } = useLanguage();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  const save = useUpdateMyProfile({ mutation: { onSuccess: () => queryClient.invalidateQueries() } });
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [city, setCity] = useState(profile.city ?? "");
  const [theme, setTheme] = useState<Theme>(profile.theme);
  const [message, setMessage] = useState("");

  useEffect(() => {
    Appearance.setColorScheme(profile.theme);
  }, [profile.theme]);

  const updatePreference = async (data: { preferredLanguage?: Language; theme?: Theme }) => {
    setMessage("");
    if (data.preferredLanguage) setLanguage(data.preferredLanguage);
    if (data.theme) {
      setTheme(data.theme);
      Appearance.setColorScheme(data.theme);
    }
    try {
      await save.mutateAsync({ data });
    } catch (error) {
      setMessage(apiErrorMessage(error, t));
    }
  };

  const saveProfile = async () => {
    setMessage("");
    try {
      await save.mutateAsync({
        data: {
          displayName: displayName.trim(),
          city: city.trim() || null,
          preferredLanguage: language,
          theme,
        },
      });
      setMessage(t("profileSaved"));
    } catch (error) {
      setMessage(apiErrorMessage(error, t));
    }
  };

  const roleLabel =
    profile.role === "administrator"
      ? t("roleAdministrator")
      : profile.role === "moderator"
        ? t("roleModerator")
        : profile.role === "coordinator"
          ? t("roleCoordinator")
          : profile.role === "mentor"
            ? t("roleMentor")
            : t("roleVolunteer");

  const doSignOut = async () => {
    await signOut();
    queryClient.clear();
  };

  return (
    <>
      <Surface style={styles.roleCard}>
        {imageUrl ? <Image source={{ uri: imageUrl }} style={styles.avatar} /> : <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <Text style={[styles.avatarText, { color: colors.primaryForeground }]}>
            {displayName.trim().split(/\s+/).slice(0, 2).map((part) => part.slice(0, 1)).join("").toUpperCase() || "?"}
          </Text>
        </View>}
        <View style={styles.roleCopy}>
          <Text style={[styles.profileName, { color: colors.foreground }]}>{displayName || t("profile")}</Text>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>{profile.city || t("city")}</Text>
        </View>
        <Text style={[styles.roleTag, { color: colors.foreground, backgroundColor: colors.accent }]}>{roleLabel}</Text>
      </Surface>
      <Surface style={styles.form}>
        <SectionTitle title={t("profile")} />
        <TextField label={t("displayName")} value={displayName} onChangeText={setDisplayName} testID="profile-name" />
        <TextField label={t("city")} value={city} onChangeText={setCity} testID="profile-city" />
        <AppButton label={t("save")} onPress={saveProfile} loading={save.isPending} testID="profile-save" />
        {message ? <Text style={[styles.message, { color: message === t("profileSaved") ? colors.foreground : colors.destructive }]}>{message}</Text> : null}
      </Surface>
      <Surface style={styles.preferences}>
        <SectionTitle title={t("preferences")} />
        <Text style={[styles.preferenceLabel, { color: colors.mutedForeground }]}>{t("language")}</Text>
        <View style={styles.choiceRow}>
          <Choice label="Русский" selected={language === "ru"} onPress={() => void updatePreference({ preferredLanguage: "ru" })} />
          <Choice label="Кыргызча" selected={language === "ky"} onPress={() => void updatePreference({ preferredLanguage: "ky" })} />
        </View>
        <Text style={[styles.preferenceLabel, { color: colors.mutedForeground }]}>{t("theme")}</Text>
        <View style={styles.choiceRow}>
          <Choice label={t("light")} selected={theme === "light"} onPress={() => void updatePreference({ theme: "light" })} />
          <Choice label={t("dark")} selected={theme === "dark"} onPress={() => void updatePreference({ theme: "dark" })} />
        </View>
      </Surface>
      <Surface style={styles.notifications}>
        <SectionTitle title={t("notifications")} />
        {notificationLoading ? (
          <LoadingState />
        ) : notificationError ? (
          <View style={styles.notificationError}>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>{apiErrorMessage(notificationError, t)}</Text>
            <Pressable accessibilityRole="button" onPress={onNotificationRetry}><Text style={[styles.notificationTitle, { color: colors.foreground }]}>{t("retry")}</Text></Pressable>
          </View>
        ) : notificationItems.length === 0 ? (
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>{t("notificationsEmpty")}</Text>
        ) : (
          notificationItems.slice(0, 4).map((item) => (
            <View key={item.id} style={[styles.notification, { borderBottomColor: colors.border }]}>
              <Text style={[styles.notificationTitle, { color: colors.foreground }]}>{item.title}</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{item.message}</Text>
            </View>
          ))
        )}
      </Surface>
      <AppButton label={t("signOut")} onPress={doSignOut} secondary testID="sign-out" />
    </>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        {
          backgroundColor: selected ? colors.primary : colors.card,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text style={[styles.choiceText, { color: selected ? colors.primaryForeground : colors.foreground }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  roleCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 18, fontFamily: "Manrope_800ExtraBold" },
  roleCopy: { flex: 1, gap: 3 },
  profileName: { fontSize: 16, fontFamily: "Manrope_700Bold" },
  meta: { fontSize: 13, lineHeight: 19, fontFamily: "DM_Sans_400Regular" },
  roleTag: { overflow: "hidden", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, fontSize: 11, fontFamily: "DM_Sans_700Bold" },
  form: { gap: 14 },
  message: { fontSize: 13, lineHeight: 19, fontFamily: "DM_Sans_500Medium" },
  preferences: { gap: 14 },
  preferenceLabel: { fontSize: 13, fontFamily: "DM_Sans_600SemiBold" },
  choiceRow: { flexDirection: "row", gap: 9 },
  choice: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 16, paddingHorizontal: 10 },
  choiceText: { fontSize: 13, fontFamily: "DM_Sans_700Bold" },
  notifications: { gap: 12 },
  notification: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10, gap: 4 },
  notificationTitle: { fontSize: 14, fontFamily: "DM_Sans_700Bold" },
  notificationError: { gap: 8 },
});
