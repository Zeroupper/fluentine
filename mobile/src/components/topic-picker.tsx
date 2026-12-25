import { View } from "react-native";
import { tr } from "../languages/tr";
import { Button } from "../ui/button";
import { Chips, LevelPicker } from "../ui/choice";
import { ErrorBox } from "../ui/feedback";
import { Bottom } from "../ui/screen";
import { Text } from "../ui/text";

type Props = {
  topics: string[];
  topic: string;
  onTopic: (topic: string) => void;
  label: string;
  busyLabel: string;
  request: { busy: boolean; error?: string };
  onStart: () => void;
};

/** What an AI exercise is about and how hard it is, and the button to get it. */
export function TopicPicker({ topics, topic, onTopic, request, onStart, ...labels }: Props) {
  return (
    <>
      <LevelPicker disabled={request.busy} />
      <View style={{ gap: 8, marginVertical: 12 }}>
        <Text variant="title">{tr("Topic")}</Text>
        <Chips
          options={topics.map((value) => ({ value, label: tr(value) }))}
          selected={[topic]}
          onPress={onTopic}
          disabled={request.busy}
        />
      </View>
      <Bottom>
        {request.error && <ErrorBox message={request.error} />}
        <Button
          label={request.busy ? labels.busyLabel : labels.label}
          busy={request.busy}
          onPress={onStart}
        />
      </Bottom>
    </>
  );
}

export const textTopics = ["Travel", "Food", "Work", "Family", "Hobbies", "Nature", "Sports"];
