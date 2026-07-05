import { getSupabase } from "./client";

export function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
) {
  return getSupabase().auth.signUp({
    email,
    password,
    options: displayName ? { data: { full_name: displayName } } : undefined,
  });
}

export function signInWithEmail(email: string, password: string) {
  return getSupabase().auth.signInWithPassword({ email, password });
}

export function signInWithGoogle(redirectTo?: string) {
  return getSupabase().auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo:
        redirectTo ??
        (typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined),
    },
  });
}

export function signOut() {
  return getSupabase().auth.signOut();
}
