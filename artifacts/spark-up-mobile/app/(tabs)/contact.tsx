import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useCreateCollaborationRequest, type CollaborationRequestInputTopic } from "@workspace/api-client-react";
import { apiErrorMessage, AppButton, PageTitle, Screen, Surface, TextField } from "@/components/AppUI";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/i18n/language";

const topics: CollaborationRequestInputTopic[] = ["partnership", "volunteering", "animal-help", "donation", "other"];

export default function ContactScreen() {
  const colors = useColors();
  const { t } = useLanguage();
  const createRequest = useCreateCollaborationRequest();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [message, setMessage] = useState("");
  const [topic, setTopic] = useState<CollaborationRequestInputTopic>("partnership");
  const [feedback, setFeedback] = useState("");
  const topicLabels: Record<CollaborationRequestInputTopic, string> = {
    partnership: t("topicPartnership"),
    volunteering: t("topicVolunteering"),
    "animal-help": t("topicAnimalHelp"),
    donation: t("topicDonation"),
    other: t("topicOther"),
  };
  const submit = async () => {
    if (name.trim().length < 2 || message.trim().length < 10) {
      setFeedback(t("contactValidation"));
      return;
    }
    setFeedback("");
    try {
      await createRequest.mutateAsync({ data: { name: name.trim(), email: email.trim(), organization: organization.trim() || null, topic, message: message.trim() } });
      setName("");
      setEmail("");
      setOrganization("");
      setMessage("");
      setFeedback(t("requestSent"));
    } catch (error) {
      setFeedback(apiErrorMessage(error, t));
    }
  };
  return (
    <Screen keyboardAware>
      <PageTitle eyebrow={t("contact")} title={t("contact")} subtitle={t("contactIntro")} />
      <Surface style={styles.form}>
        <TextField label={t("displayName")} value={name} onChangeText={setName} testID="contact-name" />
        <TextField label={t("email")} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" testID="contact-email" />
        <TextField label={t("organization")} value={organization} onChangeText={setOrganization} testID="contact-organization" />
        <Text style={[styles.label, { color: colors.foreground }]}>{t("topic")}</Text>
        <View style={styles.topicList}>
          {topics.map((item) => (
            <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: topic === item }} onPress={() => setTopic(item)} style={({ pressed }) => [styles.topic, { backgroundColor: topic === item ? colors.primary : colors.card, borderColor: topic === item ? colors.primary : colors.border, opacity: pressed ? 0.78 : 1 }]}>
              <Text style={[styles.topicText, { color: topic === item ? colors.primaryForeground : colors.foreground }]}>{topicLabels[item]}</Text>
            </Pressable>
          ))}
        </View>
        <TextField label={t("message")} value={message} onChangeText={setMessage} multiline testID="contact-message" />
        {feedback ? <Text style={[styles.feedback, { color: feedback === t("requestSent") ? colors.foreground : colors.destructive }]}>{feedback}</Text> : null}
        <AppButton label={t("sendRequest")} onPress={submit} loading={createRequest.isPending} disabled={!name.trim() || !message.trim()} testID="contact-submit" />
      </Surface>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  label: { fontSize: 13, fontFamily: "DM_Sans_600SemiBold" },
  topicList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  topic: { minHeight: 40, paddingHorizontal: 12, justifyContent: "center", borderWidth: 1, borderRadius: 999 },
  topicText: { fontSize: 12, fontFamily: "DM_Sans_700Bold" },
  feedback: { fontSize: 13, lineHeight: 19, fontFamily: "DM_Sans_500Medium" },
});
