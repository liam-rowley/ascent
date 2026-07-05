import { createBrowserRouter, Navigate } from "react-router-dom";
import { RootLayout } from "./routes/RootLayout";
import { RequireAuth } from "./routes/RequireAuth";
import { LoginPage } from "./routes/LoginPage";
import { SignUpPage } from "./routes/SignUpPage";
import { AuthCallbackPage } from "./routes/AuthCallbackPage";
import { DashboardPage } from "./routes/DashboardPage";
import { ImportPage } from "./routes/ImportPage";
import { EditQuizPage } from "./routes/EditQuizPage";
import { TakeExamPage } from "./routes/TakeExamPage";
import { ResultsPage } from "./routes/ResultsPage";
import { HistoryPage } from "./routes/HistoryPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignUpPage /> },
  { path: "/auth/callback", element: <AuthCallbackPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "import", element: <ImportPage /> },
          { path: "quizzes/new", element: <EditQuizPage /> },
          { path: "quizzes/:id/edit", element: <EditQuizPage /> },
          { path: "quizzes/:id/take", element: <TakeExamPage /> },
          { path: "quizzes/:id/results/:attemptId", element: <ResultsPage /> },
          { path: "quizzes/:id/history", element: <HistoryPage /> },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
