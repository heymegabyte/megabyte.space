import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inspectLogin } from "./login-contract.mjs";

// The active router serves this self-contained page before loading any app assets.
const router = readFileSync(new URL("../cloudflare-os/packages/router/src/index.ts", import.meta.url), "utf8");
const html = router.match(/const LOGIN_HTML = `([\s\S]*?)`;/)?.[1];

test("the router's explicit sign-in page offers all three public methods", () => {
  assert.ok(html);
  assert.deepEqual(inspectLogin(html), {
    gate: true, google: true, github: true, magicLink: true, passwordless: true,
  });
});

test("the login verifier catches a missing endpoint or a password form", () => {
  assert.equal(inspectLogin(html.replaceAll("sign-in/social", "")).google, false);
  assert.equal(inspectLogin(html.replaceAll("sign-in/magic-link", "")).magicLink, false);
  assert.equal(inspectLogin(html.replaceAll("GitHub", "")).github, false);
  for (const input of ['<input type="password">', "<input TYPE = 'PASSWORD'>", "<input type=password>", '<input id="mb-password">']) {
    assert.equal(inspectLogin(html + input).passwordless, false);
  }
});
