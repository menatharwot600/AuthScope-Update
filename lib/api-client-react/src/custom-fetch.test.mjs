import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { customFetch, setDemoActor } from "./custom-fetch.ts";

const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;
let capturedHeaders;

beforeEach(() => {
  capturedHeaders = undefined;
  setDemoActor("bob");
  globalThis.window = {
    localStorage: {
      getItem: () => "bob",
    },
  };
  globalThis.fetch = async (_input, init) => {
    capturedHeaders = new Headers(init?.headers);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  setDemoActor("alice");
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
});

test("the selected synthetic actor is sent to demo-resource requests", async () => {
  await customFetch("/api/demo/resources/101", { responseType: "json" });
  assert.equal(capturedHeaders.get("x-demo-user"), "bob");
});

test("the synthetic actor header is not sent to account-scoped APIs", async () => {
  await customFetch("/api/tests/runs", { responseType: "json" });
  assert.equal(capturedHeaders.has("x-demo-user"), false);
});
