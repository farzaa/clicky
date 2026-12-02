import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import worker from "../src/index.ts";

const environment = {
  ANTHROPIC_API_KEY: "test-anthropic-key",
  ELEVENLABS_API_KEY: "test-elevenlabs-key",
  ELEVENLABS_VOICE_ID: "test-voice-id",
  ASSEMBLYAI_API_KEY: "test-assemblyai-key",
};

const routes = ["/chat", "/tts", "/transcribe-token"];
const originalFetch = globalThis.fetch;
const originalConsoleError = console.error;

beforeEach(() => {
  console.error = () => {};
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  console.error = originalConsoleError;
});

for (const route of routes) {
  test(`preserves the upstream error content type for ${route}`, async () => {
    globalThis.fetch = async () => new Response("<html>Bad Gateway</html>", {
      status: 502,
      headers: { "content-type": "text/html" },
    });

    const response = await worker.fetch(
      new Request(`https://worker.example${route}`, { method: "POST", body: "{}" }),
      environment,
    );

    assert.equal(response.status, 502);
    assert.equal(response.headers.get("content-type"), "text/html");
    assert.equal(await response.text(), "<html>Bad Gateway</html>");
  });

  test(`defaults an unspecified upstream error content type to JSON for ${route}`, async () => {
    globalThis.fetch = async () => new Response(null, { status: 502 });

    const response = await worker.fetch(
      new Request(`https://worker.example${route}`, { method: "POST", body: "{}" }),
      environment,
    );

    assert.equal(response.status, 502);
    assert.equal(response.headers.get("content-type"), "application/json");
  });
}
