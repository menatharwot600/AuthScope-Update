import assert from "node:assert/strict";
import test from "node:test";

process.env.NODE_ENV = "development";
process.env.LOCAL_DEMO_AUTH = "true";
process.env.LOCAL_DEMO_DATABASE_URL =
  "postgresql://authscope_local:test-only@127.0.0.1:5432/authscope_local_demo";

const { requireAuth } = await import("./authscope-auth.ts");

test("explicit local demo auth uses only the fixed local account", () => {
  const response = { locals: {} };
  let continued = false;

  requireAuth({}, response, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.equal(response.locals.authscopeUserId, "local-demo-user");
});
