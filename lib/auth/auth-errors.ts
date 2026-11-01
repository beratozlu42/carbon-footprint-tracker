type AuthErrorLike = {
  name?: string;
  code?: string;
} | null;

export function isUnauthenticatedAuthError(error: AuthErrorLike): boolean {
  return error?.name === "AuthSessionMissingError" || error?.code === "user_not_found";
}
