import React, { useState } from "react";
import { Platform, Text, View, StyleSheet } from "react-native";
import { Redirect, type Href, useRouter } from "expo-router";
import { useAuth, useSignIn } from "@clerk/expo";
import { Pressable } from "react-native";
import { AppButton, LoadingState, PageTitle, Screen, Surface, TextField } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

function errorText(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return fallback;
}

export default function SignInScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verifyWithEmail, setVerifyWithEmail] = useState(false);
  const [message, setMessage] = useState("");

  if (!isLoaded) return <Screen bottomSpace={24}><LoadingState /></Screen>;
  if (isSignedIn) return <Redirect href="/(tabs)" />;

  const finishSignIn = async () => {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          setMessage(t("tryAgain"));
          return;
        }
        const url = decorateUrl("/(tabs)");
        if (Platform.OS === "web" && url.startsWith("http")) {
          window.location.href = url;
        } else {
          router.replace(url as Href);
        }
      },
    });
  };

  const submit = async () => {
    setMessage("");
    if (password.length < 1) {
      setMessage(t("genericAuthError"));
      return;
    }
    const { error } = await signIn.password({ emailAddress: emailAddress.trim(), password });
    if (error) {
      setMessage(errorText(error, t("genericAuthError")));
      return;
    }
    if (signIn.status === "complete") {
      await finishSignIn();
      return;
    }
    if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
      const emailCodeFactor = signIn.supportedSecondFactors?.find(
        (factor) => factor.strategy === "email_code",
      );
      if (emailCodeFactor) {
        const result = await signIn.mfa.sendEmailCode();
        if (result.error) {
          setMessage(errorText(result.error, t("genericAuthError")));
          return;
        }
        setVerifyWithEmail(true);
        return;
      }
    }
    setMessage(t("genericAuthError"));
  };

  const verify = async () => {
    const result = await signIn.mfa.verifyEmailCode({ code });
    if (result.error) {
      setMessage(errorText(result.error, t("codeError")));
      return;
    }
    if (signIn.status === "complete") await finishSignIn();
    else setMessage(t("codeError"));
  };

  const busy = fetchStatus === "fetching";

  return (
    <Screen keyboardAware bottomSpace={24} contentStyle={styles.formContent}>
      <View style={styles.brandMark}>
        <Text style={[styles.brandText, { color: colors.foreground }]}>Spark Up</Text>
        <View style={[styles.brandDot, { backgroundColor: colors.primary }]} />
      </View>
      <PageTitle
        eyebrow={t("appName")}
        title={verifyWithEmail ? t("verifyEmail") : t("signInTitle")}
        subtitle={verifyWithEmail ? t("verificationSent") : t("signInSubtitle")}
      />
      <Surface style={styles.form}>
        {verifyWithEmail ? (
          <>
            <TextField
              label={t("verificationCode")}
              value={code}
              onChangeText={setCode}
              keyboardType="numeric"
              testID="sign-in-code"
            />
            {message ? <Text style={[styles.message, { color: colors.destructive }]}>{message}</Text> : null}
            <AppButton
              label={t("verify")}
              onPress={verify}
              loading={busy}
              disabled={!code.trim()}
              testID="verify-sign-in"
            />
            <AppButton
              label={t("sendCode")}
              onPress={() => signIn.mfa.sendEmailCode()}
              secondary
              disabled={busy}
            />
          </>
        ) : (
          <>
            <TextField
              label={t("email")}
              value={emailAddress}
              onChangeText={setEmailAddress}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              testID="sign-in-email"
            />
            <TextField
              label={t("password")}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              testID="sign-in-password"
            />
            {message ? <Text style={[styles.message, { color: colors.destructive }]}>{message}</Text> : null}
            <AppButton
              label={t("signIn")}
              onPress={submit}
              loading={busy}
              disabled={!emailAddress.trim() || !password}
              testID="sign-in-submit"
            />
          </>
        )}
      </Surface>
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.mutedForeground }]}>{t("noAccount")}</Text>
        <Pressable onPress={() => router.push("/(auth)/sign-up")} accessibilityRole="link">
          <Text style={[styles.link, { color: colors.foreground }]}>{t("signUp")}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  formContent: { flexGrow: 1, justifyContent: "center", gap: 20 },
  brandMark: { flexDirection: "row", alignItems: "center", gap: 6 },
  brandText: { fontSize: 20, fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.5 },
  brandDot: { width: 8, height: 8, borderRadius: 4 },
  form: { gap: 16 },
  message: { fontSize: 13, lineHeight: 19, fontFamily: "DM_Sans_500Medium" },
  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingVertical: 6 },
  footerText: { fontSize: 14, fontFamily: "DM_Sans_400Regular" },
  link: { fontSize: 14, fontFamily: "DM_Sans_700Bold" },
});
