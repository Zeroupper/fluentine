import { useHeaderHeight } from "expo-router/react-navigation";
import { createContext, useContext, useRef, type ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ScrollToEnd = createContext(() => {});

/** Shows the end of the screen, where the answer to the learner appears. */
export const useScrollToEnd = () => useContext(ScrollToEnd);

type Props = {
  children: ReactNode;
  /** Stays in place above the part that scrolls. */
  top?: ReactNode;
  bottom?: ReactNode;
  /** A new one starts again at the top. */
  scrollKey?: string | number;
};

/** The body of a screen: scrolls, and keeps clear of the keyboard. */
export function Screen({ children, top, bottom, scrollKey }: Props) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={useHeaderHeight()}
      style={{ flex: 1 }}
    >
      {top}
      <ScrollToEnd value={() => scroll.current?.scrollToEnd()}>
        <ScrollView
          key={scrollKey}
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            padding: 20,
            paddingBottom: 20 + (bottom ? 0 : insets.bottom),
            gap: 14,
          }}
        >
          {children}
        </ScrollView>
      </ScrollToEnd>
      {bottom}
    </KeyboardAvoidingView>
  );
}
