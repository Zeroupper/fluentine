import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tr } from "../languages/tr";
import { useTheme } from "./theme";

/** Slides up over the screen; a tap beside it closes it. */
export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1 }} accessibilityLabel={tr("Back")} onPress={onClose} />
      <View
        style={{
          maxHeight: "80%",
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          backgroundColor: theme.surface,
          borderColor: theme.line,
          borderWidth: 2,
          borderBottomWidth: 0,
        }}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 28 + insets.bottom, gap: 14 }}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}
