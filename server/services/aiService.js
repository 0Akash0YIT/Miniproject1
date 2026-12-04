const DEFAULT_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai";
const DEFAULT_MODEL = "gemini-3.1-flash-lite";
const REQUEST_TIMEOUT_MS = 30000;
const MAX_REPLY_TOKENS = 700;

function getAIConfiguration() {
  const baseUrl = process.env.AI_BASE_URL || DEFAULT_BASE_URL;
  const model = process.env.AI_MODEL || DEFAULT_MODEL;
  let endpoint;

  try {
    endpoint = new URL(
      `${baseUrl.replace(/\/+$/, "")}/chat/completions`
    );
  } catch {
    throw new Error("AI_BASE_URL must be a valid HTTP(S) URL.");
  }

  if (
    !["http:", "https:"].includes(endpoint.protocol) ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw new Error("AI_BASE_URL must use HTTP or HTTPS.");
  }

  if (
    endpoint.protocol === "http:" &&
    !["localhost", "127.0.0.1", "::1"].includes(endpoint.hostname) &&
    process.env.NODE_ENV === "production"
  ) {
    throw new Error("Use HTTPS for hosted AI providers in production.");
  }

  const apiKey = process.env.AI_API_KEY;
  if (
    !apiKey &&
    !["localhost", "127.0.0.1", "::1"].includes(endpoint.hostname)
  ) {
    throw new Error("AI_API_KEY is required for hosted AI providers.");
  }

  if (!model.trim() || model.length > 120) {
    throw new Error("AI_MODEL must name a supported model.");
  }

  return { endpoint, model, apiKey };
}

async function createChatCompletion(messages, { maxTokens = MAX_REPLY_TOKENS } = {}) {
  let config;
  try {
    config = getAIConfiguration();
  } catch {
    const error = new Error(
      "AI is not configured. Check AI_BASE_URL, AI_MODEL, and AI_API_KEY in the server environment."
    );
    error.status = 503;
    throw error;
  }

  const headers = { "Content-Type": "application/json" };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  let response;
  try {
    response = await fetch(config.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: 0.4,
        max_tokens: Math.min(maxTokens, MAX_REPLY_TOKENS),
        stream: false,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    const error = new Error(
      "The AI service is unavailable. Start the configured AI server or try again later."
    );
    error.status = 503;
    throw error;
  }

  if (!response.ok) {
    await response.body?.cancel();
    const error = new Error(
      response.status === 401 || response.status === 403
        ? "The configured AI provider rejected its credentials. Check AI_API_KEY."
        : "The AI provider could not complete the request. Check the configured model and try again."
    );
    error.status = response.status === 429 ? 429 : 503;
    throw error;
  }

  let result;
  try {
    result = await response.json();
  } catch {
    const error = new Error("The AI provider returned an invalid response.");
    error.status = 503;
    throw error;
  }

  const reply = result.choices?.[0]?.message?.content;
  if (typeof reply !== "string" || !reply.trim()) {
    const error = new Error("The AI provider returned an empty response.");
    error.status = 503;
    throw error;
  }

  return reply.trim().slice(0, 8000);
}

module.exports = createChatCompletion;
