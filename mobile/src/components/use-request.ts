import { useEffect, useRef, useState } from "react";
import { AiError } from "../ai/chat";
import { tr } from "../languages/tr";

export function errorMessage(e: unknown): string {
  if (e instanceof AiError) return e.message;
  console.warn(e);
  return tr("Something went wrong, try again.");
}

/** Runs one request to the AI at a time. */
export function useRequest() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);

  /** `onDone` is skipped when the learner has left the screen meanwhile. */
  async function run<T>(request: () => Promise<T>, onDone: (result: T) => void) {
    setBusy(true);
    setError(undefined);
    try {
      const result = await request();
      if (!gone.current) onDone(result);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}
