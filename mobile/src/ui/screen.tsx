import { BottomTabBarHeightContext } from "expo-router/js-tabs";
import { useHeaderHeight } from "expo-router/react-navigation";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { KeyboardAvoidingView, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ScrollToEnd = createContext(() => {});

/** Shows the end of the screen, where the answer to the learner appears. */
export const useScrollToEnd = () => useContext(ScrollToEnd);

const SetBottom = createContext<(bottom: ReactNode) => void>(() => {});

/** Keeps the buttons in it at the bottom of the screen, below the part that
 * scrolls. One at a time. */
export function Bottom({ children }: { children: ReactNode }) {
  const setBottom = useContext(SetBottom);
  useLayoutEffect(() => setBottom(children), [setBottom, children]);
  useLayoutEffect(() => () => setBottom(null), [setBottom]);
  return null;
}

type Props = {
  children: ReactNode;
  /** Stays in place above the part that scrolls. */
  top?: ReactNode;
  /** A new one starts again at the top. */
  scrollKey?: string | number;
};

/** The body of a screen: scrolls, and keeps clear of the keyboard. */
export function Screen({ children, top, scrollKey }: Props) {
  const insets = useSafeAreaInsets();
  // The tab bar already keeps clear of the edge.
  const edge = useContext(BottomTabBarHeightContext) === undefined ? insets.bottom : 0;
  const [bottom, setBottom] = useState<ReactNode>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  // Always the same one: what uses it may set the bottom, which renders this again.
  const scrollToEnd = useCallback(() => scroll.current?.scrollToEnd(), []);
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={useHeaderHeight()}
      style={{ flex: 1 }}
    >
      {top}
      <ScrollToEnd value={scrollToEnd}>
        <ScrollView
          key={scrollKey}
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            padding: 20,
            paddingBottom: 20 + (bottom ? 0 : edge),
            gap: 14,
          }}
        >
          <SetBottom value={setBottom}>{children}</SetBottom>
        </ScrollView>
      </ScrollToEnd>
      {bottom && (
        <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 + edge, gap: 12 }}>
          {bottom}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
