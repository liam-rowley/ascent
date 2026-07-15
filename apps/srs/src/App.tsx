// Defaults to the production hub domain; overridable at build time for
// path-based hosts (e.g. the repo root on GitHub Pages).
const HUB_URL =
  import.meta.env.VITE_HUB_URL ??
  (import.meta.env.DEV ? "http://localhost:5173" : "https://ascent.app");

function App() {
  return (
    <div className="grid min-h-svh place-items-center bg-slate-50 px-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="max-w-md text-center">
        <span className="text-5xl" aria-hidden="true">
          🔁
        </span>
        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
          Ascent · Spaced Repetition
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Coming soon</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400">
          A spaced-repetition app to help you review what you learn on a
          schedule that beats forgetting. We're building it next.
        </p>
        <a
          href={HUB_URL}
          className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline dark:text-brand-400"
        >
          ← Back to Ascent
        </a>
      </div>
    </div>
  );
}

export default App;
