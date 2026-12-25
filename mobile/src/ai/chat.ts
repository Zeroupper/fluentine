import { aiModel, defaultModel } from "../data/settings";
import { loadApiKey } from "../data/api-key";
import { tr } from "../languages/tr";

/** Its message is shown to the learner. */
export class AiError extends Error {}

export type Schema = Record<string, unknown>;

/** Every field is required: strict mode has no optional ones. */
export const object = (properties: Record<string, Schema>): Schema => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});
export const list = (items: Schema): Schema => ({ type: "array", items });
export const text: Schema = { type: "string" };
export const integer: Schema = { type: "integer" };
export const boolean: Schema = { type: "boolean" };
export const oneOf = (values: readonly string[]): Schema => ({ type: "string", enum: values });

type Request = {
  name: string;
  system: string;
  user: string;
  schema: Schema;
  maxTokens: number;
  timeoutMs?: number;
};

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Asks the model on OpenRouter for JSON in the given schema. */
export async function chat<T>(request: Request): Promise<T> {
  const key = loadApiKey();
  if (!key) throw new AiError(tr("Add an OpenRouter API key in Settings."));
  const model = aiModel();
  const body = JSON.stringify({
    model,
    max_tokens: request.maxTokens,
    // Reasoning only slows these answers down. Some other models reject turning
    // it off.
    ...(model === defaultModel && { reasoning: { effort: "none" } }),
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: request.user },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: request.name, strict: true, schema: request.schema },
    },
  });

  for (let attempt = 1; ; attempt++) {
    const { status, retryAfter, answer } = await post(key, body, request.timeoutMs ?? 25_000);
    if (status === 200) return parse<T>(answer);
    if (status === 401) throw new AiError(tr("Invalid API key. Check it in Settings."));
    if (status === 402) throw new AiError(tr("Not enough OpenRouter credit in your account."));
    if (status === 429 && attempt <= 2) {
      await sleep(Math.min(Math.max(retryAfter, 1), 10) * 1000);
    } else if (status >= 500 && attempt <= 3) {
      await sleep(2 ** (attempt - 1) * 1000);
    } else {
      throw new AiError(tr("Server error ({0}). Try again later.", status));
    }
  }
}

async function post(key: string, body: string, timeoutMs: number) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body,
      signal: abort.signal,
    });
    return {
      status: response.status,
      retryAfter: Number(response.headers.get("retry-after")) || 2,
      answer: await response.text(),
    };
  } catch {
    throw new AiError(
      abort.signal.aborted
        ? tr("Timed out. Check your internet and try again.")
        : tr("Network error. Check your internet connection."),
    );
  } finally {
    clearTimeout(timer);
  }
}

function parse<T>(answer: string): T {
  const json = <R>(source: string): R => {
    try {
      return JSON.parse(source);
    } catch {
      throw new AiError(tr("Could not read the response, try again."));
    }
  };
  type Reply = { choices?: { finish_reason?: string; message?: { content?: string | null } }[] };
  const choice = json<Reply>(answer).choices?.[0];
  if (!choice) throw new AiError(tr("Got an empty response, try again."));
  if (choice.finish_reason === "length") {
    throw new AiError(tr("The response was too long. Try again."));
  }
  const content = choice.message?.content?.trim();
  if (!content) throw new AiError(tr("The model gave no answer, try again."));
  // Some models put it in a ```json fence.
  return json<T>(content.replace(/^```[a-zA-Z]*\s*/, "").replace(/```$/, ""));
}
