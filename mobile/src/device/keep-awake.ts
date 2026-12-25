import { requireOptionalNativeModule } from "expo";

type KeepAwake = Record<"activate" | "deactivate", (tag: string) => Promise<void>>;

/** Comes with expo itself. */
const native = requireOptionalNativeModule<KeepAwake>("ExpoKeepAwake");
const tag = "conversation";

/** Keeps the screen on until the returned function is called: nobody touches it
 * while they talk. */
export function keepAwake(): () => void {
  const ignore = () => {};
  native?.activate(tag).catch(ignore);
  return () => void native?.deactivate(tag).catch(ignore);
}
