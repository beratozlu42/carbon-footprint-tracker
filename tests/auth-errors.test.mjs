import assert from "node:assert/strict";
import test from "node:test";
import { isUnauthenticatedAuthError } from "../lib/auth/auth-errors.ts";

test("treats a missing auth session as unauthenticated", () => {
  assert.equal(isUnauthenticatedAuthError({ name: "AuthSessionMissingError" }), true);
});

test("treats a deleted auth user as an expired session", () => {
  assert.equal(
    isUnauthenticatedAuthError({
      name: "AuthApiError",
      code: "user_not_found",
    }),
    true,
  );
});

test("does not suppress unrelated auth errors", () => {
  assert.equal(
    isUnauthenticatedAuthError({
      name: "AuthApiError",
      code: "network_error",
    }),
    false,
  );
  assert.equal(isUnauthenticatedAuthError(null), false);
});
