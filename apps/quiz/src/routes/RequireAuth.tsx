import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@ascent/supabase";
import { Spinner } from "@ascent/ui";

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-svh place-items-center bg-slate-50 dark:bg-slate-950">
        <Spinner className="size-8" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
