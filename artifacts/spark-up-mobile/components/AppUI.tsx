import React, { type ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useColors } from "@/hooks/useColors";
import { useLanguage, type TranslationKey } from "@/i18n/language";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ScreenProps = {
  children: ReactNode;
  keyboardAware?: boolean;
  bottomSpace?: number;
  contentStyle?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  keyboardAware = false,
  bottomSpace = 116,
  contentStyle,
}: ScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const contentContainerStyle = [
    styles.screenContent,
    {
      paddingTop: Platform.OS === "web" ? Math.max(67, insets.top) + 14 : insets.top + 18,
      paddingBottom: Platform.OS === "web" ? Math.max(34, bottomSpace) : insets.bottom + bottomSpace,
    },
    contentStyle,
  ];
  const outerStyle = StyleSheet.flatten([
    styles.screen,
    { backgroundColor: colors.background },
  ]);

  if (keyboardAware) {
    return (
      <View style={outerStyle}>
        <KeyboardAwareScrollViewCompat
          style={styles.flex}
          contentContainerStyle={contentContainerStyle}
          keyboardShouldPersistTaps="handled"
          bottomOffset={28}
        >
          {children}
        </KeyboardAwareScrollViewCompat>
      </View>
    );
  }

  return (
    <View style={outerStyle}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function PageTitle({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.titleBlock}>
      {eyebrow ? (
        <Text style={[styles.eyebrow, { color: colors.mutedForeground }]}>{eyebrow}</Text>
      ) : null}
      <Text style={[styles.pageTitle, { color: colors.foreground }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function SectionTitle({ title, trailing }: { title: string; trailing?: string }) {
  const colors = useColors();
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{title}</Text>
      {trailing ? (
        <Text style={[styles.sectionTrailing, { color: colors.mutedForeground }]}>{trailing}</Text>
      ) : null}
    </View>
  );
}

export function Surface({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.surface,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius + 10,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function AppButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  secondary = false,
  testID,
}: {
  label: string;
  onPress: () => void | Promise<unknown>;
  disabled?: boolean;
  loading?: boolean;
  secondary?: boolean;
  testID?: string;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: secondary ? colors.secondary : colors.primary,
          borderColor: colors.border,
          borderRadius: colors.radius + 10,
          opacity: disabled || loading ? 0.55 : pressed ? 0.78 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? colors.foreground : colors.primaryForeground} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            { color: secondary ? colors.foreground : colors.primaryForeground },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType = "default",
  multiline = false,
  testID,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  testID?: string;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  const colors = useColors();
  return (
    <View style={styles.fieldGroup}>
      <Text style={[styles.fieldLabel, { color: colors.foreground }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        style={[
          styles.input,
          {
            backgroundColor: colors.card,
            borderColor: colors.input,
            borderRadius: colors.radius + 6,
            color: colors.foreground,
            minHeight: multiline ? 112 : 52,
            textAlignVertical: multiline ? "top" : "center",
          },
        ]}
      />
    </View>
  );
}

export function StatusBadge({ label, tone = "accent" }: { label: string; tone?: "accent" | "muted" | "danger" }) {
  const colors = useColors();
  const background =
    tone === "danger" ? colors.destructive : tone === "muted" ? colors.muted : colors.accent;
  const foreground = tone === "danger" ? colors.destructiveForeground : colors.foreground;
  return (
    <View style={[styles.badge, { backgroundColor: background, borderRadius: 999 }]}>
      <Text style={[styles.badgeText, { color: foreground }]}>{label}</Text>
    </View>
  );
}

export function LoadingState() {
  const colors = useColors();
  const { t } = useLanguage();
  return (
    <View style={styles.stateBox}>
      <ActivityIndicator color={colors.primary} />
      <Text style={[styles.stateText, { color: colors.mutedForeground }]}>{t("loading")}</Text>
    </View>
  );
}

export function EmptyState({ title, icon = "inbox" }: { title: string; icon?: React.ComponentProps<typeof Feather>["name"] }) {
  const colors = useColors();
  return (
    <View style={styles.stateBox}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.accent }]}>
        <Feather name={icon} size={20} color={colors.foreground} />
      </View>
      <Text style={[styles.stateText, { color: colors.mutedForeground }]}>{title}</Text>
    </View>
  );
}

export function ErrorState({ message, error, onRetry }: { message?: string; error?: unknown; onRetry?: () => void }) {
  const colors = useColors();
  const { t } = useLanguage();
  return (
    <Surface style={styles.errorCard}>
      <Feather name={error ? "alert-circle" : "wifi-off"} size={20} color={colors.destructive} />
      <Text style={[styles.errorText, { color: colors.foreground }]}>{error ? apiErrorMessage(error, t) : (message ?? t("tryAgain"))}</Text>
      {onRetry ? <AppButton label={t("retry")} onPress={onRetry} secondary /> : null}
    </Surface>
  );
}

export function apiErrorMessage(error: unknown, t: (key: TranslationKey) => string) {
  const status = error && typeof error === "object" && "status" in error ? Number((error as { status?: unknown }).status) : undefined;
  if (status === 401) return t("unauthorized");
  if (status === 403) return t("forbidden");
  if (status === 404) return t("notFound");
  if (status && status >= 500) return t("unavailable");
  if (error instanceof TypeError) return t("networkError");
  return t("tryAgain");
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1 },
  screenContent: {
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
    paddingHorizontal: 22,
    gap: 22,
  },
  titleBlock: { gap: 8, marginBottom: 2 },
  eyebrow: { fontSize: 11, fontFamily: "DM_Sans_700Bold", letterSpacing: 1.3, textTransform: "uppercase" },
  pageTitle: { fontSize: 32, lineHeight: 38, fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.8 },
  subtitle: { fontSize: 15, lineHeight: 23, fontFamily: "DM_Sans_400Regular" },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  sectionTitle: { fontSize: 19, fontFamily: "Manrope_700Bold", letterSpacing: -0.3 },
  sectionTrailing: { fontSize: 13, fontFamily: "DM_Sans_500Medium" },
  surface: {
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  button: {
    minHeight: 52,
    borderWidth: 1,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: 15, fontFamily: "DM_Sans_700Bold" },
  fieldGroup: { gap: 8 },
  fieldLabel: { fontSize: 13, fontFamily: "DM_Sans_600SemiBold" },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "DM_Sans_400Regular",
  },
  badge: { alignSelf: "flex-start", paddingHorizontal: 11, paddingVertical: 6 },
  badgeText: { fontSize: 11, fontFamily: "DM_Sans_700Bold" },
  stateBox: { alignItems: "center", justifyContent: "center", paddingVertical: 26, gap: 12 },
  emptyIcon: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  stateText: { textAlign: "center", fontSize: 14, lineHeight: 20, fontFamily: "DM_Sans_500Medium" },
  errorCard: { alignItems: "flex-start" },
  errorText: { fontSize: 14, lineHeight: 21, fontFamily: "DM_Sans_500Medium" },
});
