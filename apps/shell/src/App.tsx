import { useAuth, signOut } from "@ascent/supabase";
import { Button, Card, CardBody, Container } from "@ascent/ui";

interface SubApp {
  name: string;
  tagline: string;
  href: string;
  status: "live" | "soon";
  emoji: string;
}

const DEV = import.meta.env.DEV;

// Sub-app locations default to the production subdomains but can be overridden
// at build time for path-based hosts (e.g. /quiz/ on GitHub Pages).
const QUIZ_URL =
  import.meta.env.VITE_QUIZ_URL ??
  (DEV ? "http://localhost:5174" : "https://quiz.ascent.app");
const SRS_URL =
  import.meta.env.VITE_SRS_URL ??
  (DEV ? "http://localhost:5175" : "https://srs.ascent.app");

const APPS: SubApp[] = [
  {
    name: "Quiz Simulator",
    tagline: "Timed exam practice with instant scoring and answer review.",
    href: QUIZ_URL,
    status: "live",
    emoji: "🧠",
  },
  {
    name: "Spaced Repetition",
    tagline: "Review what you learn on a schedule that beats forgetting.",
    href: SRS_URL,
    status: "soon",
    emoji: "🔁",
  },
];

function App() {
  return (
    <div className="min-h-svh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <AuthBar />
      <Container className="flex max-w-4xl flex-col pb-20 pt-12 sm:pt-16">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Ascent
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Level up, one app at a time.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            A home for focused learning tools. Pick an app to get started.
          </p>
        </header>

        <div className="mt-16 grid gap-6 sm:grid-cols-2">
          {APPS.map((app) => (
            <AppCard key={app.name} app={app} />
          ))}
        </div>

        <footer className="mt-20 text-center text-sm text-slate-400">
          ascent.app
        </footer>
      </Container>
    </div>
  );
}

function AuthBar() {
  const { user, loading } = useAuth();

  return (
    <Container className="flex max-w-4xl items-center justify-end py-5 text-sm">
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
          href={`${QUIZ_URL.replace(/\/+$/, "")}/login`}
          className="font-medium text-brand-600 hover:underline dark:text-brand-400"
        >
          Sign in
        </a>
      )}
    </Container>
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
        <h2 className="mt-6 text-lg font-semibold tracking-tight">{app.name}</h2>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {app.tagline}
        </p>
        {live && (
          <span className="mt-6 text-sm font-medium text-brand-600 dark:text-brand-400">
            Open app →
          </span>
        )}
      </CardBody>
    </Card>
  );

  if (!live) return content;
  return (
    <a
      href={app.href}
      className="block rounded-2xl focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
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
