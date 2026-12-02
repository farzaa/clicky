import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import worker from "../src/index.ts";

const environment = {
  ANTHROPIC_API_KEY: "test-anthropic-key",
  ELEVENLABS_API_KEY: "test-elevenlabs-key",
  ELEVENLABS_VOICE_ID: "test-voice-id",
  ASSEMBLYAI_API_KEY: "test-assemblyai-key",
};

const originalFetch = globalThis.fetch;
let upstreamCallCount = 0;

beforeEach(() => {
  upstreamCallCount = 0;
  globalThis.fetch = async () => {
    upstreamCallCount += 1;
    return new Response(null);
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test("returns 404 for unsupported methods on unknown routes", async () => {
  for (const method of ["GET", "HEAD", "OPTIONS", "PUT", "PATCH", "DELETE"]) {
    const response = await worker.fetch(
      new Request("https://worker.example/missing", { method }),
      environment,
    );

    assert.equal(response.status, 404, method);
  }
  assert.equal(upstreamCallCount, 0);
});

test("returns 404 for unknown POST routes and non-exact paths", async () => {
  for (const path of ["/missing", "/chat/"]) {
    const response = await worker.fetch(
      new Request(`https://worker.example${path}`, { method: "POST" }),
      environment,
    );

    assert.equal(response.status, 404, path);
  }
  assert.equal(upstreamCallCount, 0);
});

test("returns 405 for unsupported methods on known routes", async () => {
  for (const route of ["/chat", "/tts", "/transcribe-token"]) {
    const response = await worker.fetch(
      new Request(`https://worker.example${route}`),
      environment,
    );

    assert.equal(response.status, 405, route);
  }
  assert.equal(upstreamCallCount, 0);
});

test("continues to forward valid POST routes", async () => {
  for (const route of ["/chat", "/tts", "/transcribe-token"]) {
    const response = await worker.fetch(
      new Request(`https://worker.example${route}`, { method: "POST", body: "{}" }),
      environment,
    );

    assert.equal(response.status, 200, route);
  }
  assert.equal(upstreamCallCount, 3);
});
