const assert = require("node:assert/strict");
const { test } = require("node:test");
const createChatCompletion = require("../services/aiService");

test("hosted Gemini configuration requires a server-side API key", async () => {
  const previous = {
    baseUrl: process.env.AI_BASE_URL,
    model: process.env.AI_MODEL,
    apiKey: process.env.AI_API_KEY,
  };
  const originalFetch = global.fetch;
  let fetchCalled = false;
  process.env.AI_BASE_URL =
    "https://generativelanguage.googleapis.com/v1beta/openai";
  process.env.AI_MODEL = "gemini-3.1-flash-lite";
  delete process.env.AI_API_KEY;
  global.fetch = async () => {
    fetchCalled = true;
    throw new Error("Hosted AI must not be called without a configured key.");
  };

  try {
    await assert.rejects(
      createChatCompletion([{ role: "user", content: "Hello" }]),
      (error) => error.status === 503 && /AI_API_KEY/i.test(error.message)
    );
    assert.equal(fetchCalled, false);
  } finally {
    if (previous.baseUrl === undefined) delete process.env.AI_BASE_URL;
    else process.env.AI_BASE_URL = previous.baseUrl;
    if (previous.model === undefined) delete process.env.AI_MODEL;
    else process.env.AI_MODEL = previous.model;
    if (previous.apiKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = previous.apiKey;
    global.fetch = originalFetch;
  }
});

test("local Ollama configuration does not require an API key", async () => {
  const previous = {
    baseUrl: process.env.AI_BASE_URL,
    model: process.env.AI_MODEL,
    apiKey: process.env.AI_API_KEY,
  };
  const originalFetch = global.fetch;
  process.env.AI_BASE_URL = "http://127.0.0.1:11434/v1";
  process.env.AI_MODEL = "test-local-model";
  delete process.env.AI_API_KEY;
  global.fetch = async (url, options) => {
    assert.equal(url.href, "http://127.0.0.1:11434/v1/chat/completions");
    assert.equal(options.headers.Authorization, undefined);
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: "Local reply." } }],
      }),
    };
  };

  try {
    assert.equal(
      await createChatCompletion([{ role: "user", content: "Hello" }]),
      "Local reply."
    );
  } finally {
    if (previous.baseUrl === undefined) delete process.env.AI_BASE_URL;
    else process.env.AI_BASE_URL = previous.baseUrl;
    if (previous.model === undefined) delete process.env.AI_MODEL;
    else process.env.AI_MODEL = previous.model;
    if (previous.apiKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = previous.apiKey;
    global.fetch = originalFetch;
  }
});
