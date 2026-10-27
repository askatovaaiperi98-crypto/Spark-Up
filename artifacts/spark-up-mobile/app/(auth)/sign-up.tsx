import React, { useState } from "react";
import { Platform, Text, View, StyleSheet } from "react-native";
import { Redirect, type Href, useRouter } from "expo-router";
import { useAuth, useSignUp } from "@clerk/expo";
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

export default function SignUpScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verifyEmail, setVerifyEmail] = useState(false);
  const [message, setMessage] = useState("");

  if (!isLoaded) return <Screen bottomSpace={24}><LoadingState /></Screen>;
  if (isSignedIn) return <Redirect href="/(tabs)" />;

  const finishSignUp = async () => {
    await signUp.finalize({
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
    if (password.length < 8) {
      setMessage(t("passwordTooShort"));
      return;
    }
    const result = await signUp.password({ emailAddress: emailAddress.trim(), password });
    if (result.error) {
      setMessage(errorText(result.error, t("genericAuthError")));
      return;
    }
    const codeResult = await signUp.verifications.sendEmailCode();
    if (codeResult.error) {
      setMessage(errorText(codeResult.error, t("genericAuthError")));
      return;
    }
    setVerifyEmail(true);
  };

  const verify = async () => {
    const result = await signUp.verifications.verifyEmailCode({ code });
    if (result.error) {
      setMessage(errorText(result.error, t("codeError")));
      return;
    }
    if (signUp.status === "complete") await finishSignUp();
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
        title={verifyEmail ? t("verifyEmail") : t("signUpTitle")}
        subtitle={verifyEmail ? t("verificationSent") : t("signUpSubtitle")}
      />
      <Surface style={styles.form}>
        {verifyEmail ? (
          <>
            <TextField
              label={t("verificationCode")}
              value={code}
              onChangeText={setCode}
              keyboardType="numeric"
              testID="sign-up-code"
            />
            {message ? <Text style={[styles.message, { color: colors.destructive }]}>{message}</Text> : null}
            <AppButton
              label={t("verify")}
              onPress={verify}
              loading={busy}
              disabled={!code.trim()}
              testID="verify-sign-up"
            />
            <AppButton
              label={t("resendCode")}
              onPress={() => signUp.verifications.sendEmailCode()}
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
              testID="sign-up-email"
            />
            <TextField
              label={t("password")}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              testID="sign-up-password"
            />
            {message ? <Text style={[styles.message, { color: colors.destructive }]}>{message}</Text> : null}
            <AppButton
              label={t("signUp")}
              onPress={submit}
              loading={busy}
              disabled={!emailAddress.trim() || !password}
              testID="sign-up-submit"
            />
          </>
        )}
        <View nativeID="clerk-captcha" />
      </Surface>
      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.mutedForeground }]}>{t("hasAccount")}</Text>
        <Pressable onPress={() => router.push("/(auth)/sign-in")} accessibilityRole="link">
          <Text style={[styles.link, { color: colors.foreground }]}>{t("signIn")}</Text>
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
