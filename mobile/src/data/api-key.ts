import * as SecureStore from "expo-secure-store";

/** The learner's own OpenRouter key. Never built into the app or an update:
 * anyone could read it out of there. */
const name = "openrouter_api_key";

export function loadApiKey(): string {
  try {
    return SecureStore.getItem(name) ?? "";
  } catch {
    return ""; // An unreadable keystore must not stop the app from starting.
  }
}

export const saveApiKey = (key: string) => SecureStore.setItem(name, key);
export const deleteApiKey = () => SecureStore.deleteItemAsync(name);
