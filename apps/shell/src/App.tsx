import { useAuth, signOut } from "@ascent/supabase";
import { Button, Card, CardBody } from "@ascent/ui";

interface SubApp {
  name: string;
  tagline: string;
  href: string;
  status: "live" | "soon";
  emoji: string;
}

const DEV = import.meta.env.DEV;

const APPS: SubApp[] = [
  {
    name: "Quiz Simulator",
    tagline: "Timed exam practice with instant scoring and answer review.",
    href: DEV ? "http://localhost:5174" : "https://quiz.ascent.app",
    status: "live",
    emoji: "🧠",
  },
  {
    name: "Spaced Repetition",
    tagline: "Review what you learn on a schedule that beats forgetting.",
    href: DEV ? "http://localhost:5175" : "https://srs.ascent.app",
    status: "soon",
    emoji: "🔁",
  },
];

const QUIZ_URL = DEV ? "http://localhost:5174" : "https://quiz.ascent.app";

function App() {
  return (
    <div className="min-h-svh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <AuthBar />
      <div className="mx-auto flex max-w-4xl flex-col px-6 pb-16 pt-10 sm:pt-16">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Ascent
          </p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
            Level up, one app at a time.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600 dark:text-slate-400">
            A home for focused learning tools. Pick an app to get started.
          </p>
        </header>

        <div className="mt-14 grid gap-5 sm:grid-cols-2">
          {APPS.map((app) => (
            <AppCard key={app.name} app={app} />
          ))}
        </div>

        <footer className="mt-16 text-center text-sm text-slate-400">
          ascent.app
        </footer>
      </div>
    </div>
  );
}

function AuthBar() {
  const { user, loading } = useAuth();

  return (
    <div className="mx-auto flex max-w-4xl items-center justify-end px-6 pt-4 text-sm">
      {loading ? null : user ? (
        <div className="flex items-center gap-3">
          <span className="text-slate-500">
            Signed in as{" "}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {user.email}
            </span>
          </span>
          <Button variant="ghost" size="sm" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      ) : (
        <a
          href={`${QUIZ_URL}/login`}
          className="font-medium text-brand-600 hover:underline dark:text-brand-400"
        >
          Sign in
        </a>
      )}
    </div>
  );
}

function AppCard({ app }: { app: SubApp }) {
  const live = app.status === "live";
  const content = (
    <Card
      className={
        live ? "h-full transition-shadow hover:shadow-md" : "h-full opacity-70"
      }
    >
      <CardBody className="flex h-full flex-col">
        <div className="flex items-center justify-between">
          <span className="text-3xl" aria-hidden="true">
            {app.emoji}
          </span>
          <StatusBadge status={app.status} />
        </div>
        <h2 className="mt-4 text-lg font-semibold">{app.name}</h2>
        <p className="mt-1 flex-1 text-sm text-slate-600 dark:text-slate-400">
          {app.tagline}
        </p>
        {live && (
          <span className="mt-4 text-sm font-medium text-brand-600 dark:text-brand-400">
            Open app →
          </span>
        )}
      </CardBody>
    </Card>
  );

  if (!live) return content;
  return (
    <a href={app.href} className="block focus:outline-none">
      {content}
    </a>
  );
}

function StatusBadge({ status }: { status: SubApp["status"] }) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900/40 dark:text-green-300">
        Live
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
      Coming soon
    </span>
  );
}

export default App;
