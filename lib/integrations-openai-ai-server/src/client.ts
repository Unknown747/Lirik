import OpenAI from "openai";

let _client: OpenAI | null = null;
let _key: string | undefined;
let _baseUrl: string | undefined;

function buildClient(): OpenAI {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;

  if (!apiKey) {
    throw new Error(
      "AI_INTEGRATIONS_OPENAI_API_KEY must be set. Did you forget to provision the OpenAI AI integration or configure it in the admin Settings panel?",
    );
  }
  if (!baseURL) {
    throw new Error(
      "AI_INTEGRATIONS_OPENAI_BASE_URL must be set. Did you forget to provision the OpenAI AI integration or configure it in the admin Settings panel?",
    );
  }

  return new OpenAI({ apiKey, baseURL });
}

function getClient(): OpenAI {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  const baseURL = process.env.AI_INTEGRATIONS_OPENAI_BASE_URL;
  if (!_client || apiKey !== _key || baseURL !== _baseUrl) {
    _client = buildClient();
    _key = apiKey;
    _baseUrl = baseURL;
  }
  return _client;
}

/**
 * Proxy that lazily resolves to the underlying OpenAI client.
 * Lets us call `openai.chat.completions.create(...)` without forcing
 * env vars to be present at module load time (consumers may load the
 * config at runtime, e.g. from a database).
 */
export const openai = new Proxy({} as OpenAI, {
  get(_target, prop) {
    const client = getClient() as unknown as Record<string | symbol, unknown>;
    const value = client[prop];
    if (typeof value === "function") {
      return (value as (...args: unknown[]) => unknown).bind(client);
    }
    return value;
  },
}) as OpenAI;
