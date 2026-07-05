import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@ascent/supabase";
import { Spinner } from "@ascent/ui";
import { ButtonLink } from "../components/ButtonLink";

export function AuthCallbackPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [error] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    return (
      params.get("error_description") ??
      params.get("error") ??
      hash.get("error_description") ??
      hash.get("error")
    );
  });

  useEffect(() => {
    if (error) return;
    // Once AuthProvider resolves the session (Supabase exchanges the code on
    // load), route the user onward.
    if (!loading) navigate(user ? "/" : "/login", { replace: true });
  }, [error, loading, user, navigate]);

  if (error) {
    return (
      <div className="grid min-h-svh place-items-center bg-slate-50 px-4 dark:bg-slate-950">
        <div className="max-w-sm text-center">
          <h1 className="text-lg font-semibold text-red-700 dark:text-red-300">
            Sign-in failed
          </h1>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <div className="mt-4">
            <ButtonLink to="/login" variant="secondary">
              Back to sign in
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-svh place-items-center bg-slate-50 dark:bg-slate-950">
      <Spinner className="size-8" />
    </div>
  );
}
