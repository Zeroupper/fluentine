import { Card, Fill, Row } from "../ui/card";
import { Icon, type IconName } from "../ui/icon";
import { Text } from "../ui/text";

type Props = {
  icon: IconName;
  title: string;
  about: string;
  disabled?: boolean;
  onPress: () => void;
};

export const SceneCard = ({ icon, title, about, disabled, onPress }: Props) => (
  <Card onPress={onPress} disabled={disabled}>
    <Row gap={16}>
      <Icon name={icon} size={32} />
      <Fill>
        <Text variant="title">{title}</Text>
        <Text>{about}</Text>
      </Fill>
      <Icon name="chevron-right" />
    </Row>
  </Card>
);
