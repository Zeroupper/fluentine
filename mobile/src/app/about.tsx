import { Stack } from "expo-router";
import { Linking, View } from "react-native";
import { tr } from "../languages/tr";
import { useApp } from "../state/app";
import { Button } from "../ui/button";
import { Divider } from "../ui/card";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";

export const privacyPolicy = "https://github.com/Zeroupper/openpanda/blob/main/PRIVACY.md";

export default function About() {
  const course = useApp((s) => s.course);
  return (
    <Screen>
      <Stack.Screen options={{ title: tr("About and licences") }} />
      <Text variant="heading">{course.title}</Text>
      <Text>
        {tr(
          "Personal language learning app for levels A1–B1: spaced-repetition flashcards, grammar lessons and AI practice.",
        )}
      </Text>
      <Button
        kind="outlined"
        icon="open-in-new"
        label={tr("Privacy policy")}
        onPress={() => Linking.openURL(privacyPolicy)}
      />
      <Divider />
      <Text variant="title">{tr("Data sources")}</Text>
      {course.id === "english" && (
        <Source
          title="CEFR-J Wordlist"
          about={tr("Word list and CEFR levels. © CEFR-J, CC BY-SA 4.0.")}
        />
      )}
      <Source
        title="Wiktionary"
        about={tr(
          "Dictionary data for the words. Text: CC BY-SA 4.0, Wikimedia Foundation and contributors.",
        )}
      />
      <Source
        title="wordfreq"
        about={tr("Frequency ranking for word selection. CC BY-SA 4.0.")}
      />
      <Source
        title="Google Translate"
        about={tr(
          "Translates the words you select, if they are not in the app. Only those words are sent.",
        )}
      />
      <Source title="Text-to-speech" about={tr("Text-to-speech using the device speech engine.")} />
      <Source
        title="OpenRouter"
        about={tr("AI writing feedback and text generation (with your own API key).")}
      />
    </Screen>
  );
}

const Source = ({ title, about }: { title: string; about: string }) => (
  <View>
    <Text variant="label">{title}</Text>
    <Text variant="small">{about}</Text>
  </View>
);
