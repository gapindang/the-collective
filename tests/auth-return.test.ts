import { test } from "node:test";
import assert from "node:assert/strict";
import { passwordSetupTarget } from "../src/lib/auth-return.ts";

test("Built-in invite and recovery links land on the password form", () => {
  for (const type of ["invite", "recovery"]) {
    const hash = `#access_token=example-access&refresh_token=example-refresh&type=${type}`;
    assert.equal(passwordSetupTarget("/", hash), `/reset-password${hash}`);
    assert.equal(passwordSetupTarget("/login", hash), `/reset-password${hash}`);
  }
});

test("Password setup does not loop or redirect an ordinary session", () => {
  const tokens = "#access_token=example-access&refresh_token=example-refresh&type=invite";
  assert.equal(passwordSetupTarget("/reset-password", tokens), null);
  assert.equal(passwordSetupTarget("/", tokens.replace("type=invite", "type=signup")), null);
  assert.equal(passwordSetupTarget("/", "#type=recovery"), null);
  assert.equal(passwordSetupTarget("/", ""), null);
});

test("An external redirect parameter cannot change the same-origin destination", () => {
  const result = passwordSetupTarget("/", "#access_token=a&refresh_token=b&type=invite&redirect_to=https://untrusted.example");
  assert.ok(result?.startsWith("/reset-password#"));
});
