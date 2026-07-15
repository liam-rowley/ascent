import {
  lazy,
  Suspense,
  type ComponentType,
  type ReactNode,
} from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { Spinner } from "@ascent/ui";
import { RootLayout } from "./routes/RootLayout";
import { RequireAuth } from "./routes/RequireAuth";

// Route components are code-split so the initial load stays small and heavy
// pages (e.g. the editor with react-hook-form) load on demand.
const named = <K extends string>(
  loader: () => Promise<Record<K, ComponentType>>,
  key: K,
) => lazy(() => loader().then((m) => ({ default: m[key] })));

const LoginPage = named(() => import("./routes/LoginPage"), "LoginPage");
const SignUpPage = named(() => import("./routes/SignUpPage"), "SignUpPage");
const AuthCallbackPage = named(
  () => import("./routes/AuthCallbackPage"),
  "AuthCallbackPage",
);
const DashboardPage = named(
  () => import("./routes/DashboardPage"),
  "DashboardPage",
);
const ImportPage = named(() => import("./routes/ImportPage"), "ImportPage");
const EditQuizPage = named(
  () => import("./routes/EditQuizPage"),
  "EditQuizPage",
);
const TakeExamPage = named(
  () => import("./routes/TakeExamPage"),
  "TakeExamPage",
);
const ResultsPage = named(() => import("./routes/ResultsPage"), "ResultsPage");
const HistoryPage = named(() => import("./routes/HistoryPage"), "HistoryPage");

function suspend(node: ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-svh place-items-center">
          <Spinner className="size-7" />
        </div>
      }
    >
      {node}
    </Suspense>
  );
}

// Vite guarantees BASE_URL ends with "/"; React Router wants no trailing slash.
const basename = import.meta.env.BASE_URL.replace(/\/+$/, "") || "/";

export const router = createBrowserRouter(
  [
    { path: "/login", element: suspend(<LoginPage />) },
    { path: "/signup", element: suspend(<SignUpPage />) },
    { path: "/auth/callback", element: suspend(<AuthCallbackPage />) },
    {
      element: <RequireAuth />,
      children: [
        {
          element: <RootLayout />,
          children: [
            { index: true, element: suspend(<DashboardPage />) },
            { path: "import", element: suspend(<ImportPage />) },
            { path: "quizzes/new", element: suspend(<EditQuizPage />) },
            { path: "quizzes/:id/edit", element: suspend(<EditQuizPage />) },
            { path: "quizzes/:id/take", element: suspend(<TakeExamPage />) },
            {
              path: "quizzes/:id/results/:attemptId",
              element: suspend(<ResultsPage />),
            },
            { path: "quizzes/:id/history", element: suspend(<HistoryPage />) },
          ],
        },
      ],
    },
    { path: "*", element: <Navigate to="/" replace /> },
  ],
  { basename },
);
