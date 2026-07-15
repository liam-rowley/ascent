import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth, signOut } from "@ascent/supabase";
import { Button, Container, cn } from "@ascent/ui";

const NAV = [
  { to: "/", label: "My quizzes", end: true },
  { to: "/import", label: "Import", end: false },
  { to: "/quizzes/new", label: "Create", end: false },
];

// Defaults to the production hub domain; overridable at build time for
// path-based hosts (e.g. the repo root on GitHub Pages).
const HUB_URL =
  import.meta.env.VITE_HUB_URL ??
  (import.meta.env.DEV ? "http://localhost:5173" : "https://ascent.app");

export function RootLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-svh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
        <Container className="flex items-center gap-8 py-4">
          <a
            href={HUB_URL}
            className="text-[15px] font-semibold tracking-tight"
          >
            <span className="text-brand-600 dark:text-brand-400">Ascent</span>{" "}
            Quiz
          </a>
          <nav className="flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden text-sm text-slate-500 sm:inline">
              {user?.email}
            </span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              Sign out
            </Button>
          </div>
        </Container>
      </header>
      <main className="py-10 sm:py-12">
        <Container>
          <Outlet />
        </Container>
      </main>
    </div>
  );
}
