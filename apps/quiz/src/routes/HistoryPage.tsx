import { useParams } from "react-router-dom";
import { useAuth } from "@ascent/supabase";
import { Card, CardBody, PageHeader, Spinner, cn } from "@ascent/ui";
import { ButtonLink } from "../components/ButtonLink";
import { rowToQuiz, useQuiz, useQuizAttempts } from "../lib/queries";

export function HistoryPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const attempts = useQuizAttempts(id, user!.id);
  const quizQuery = useQuiz(id);
  const quiz = quizQuery.data ? rowToQuiz(quizQuery.data) : null;

  return (
    <div>
      <PageHeader
        title={quiz?.title ?? "Quiz"}
        description="Attempt history"
        actions={<ButtonLink to={`/quizzes/${id}/take`}>Take exam</ButtonLink>}
      />

      {attempts.isLoading ? (
        <div className="grid place-items-center py-20">
          <Spinner className="size-7" />
        </div>
      ) : attempts.data && attempts.data.length > 0 ? (
        <Card>
          <CardBody className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {attempts.data.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-4 px-6 py-4"
              >
                <div className="flex items-center gap-4">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      a.passed
                        ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                        : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
                    )}
                  >
                    {a.score_percent != null ? Math.round(a.score_percent) : "–"}%
                  </span>
                  <span className="text-sm text-slate-600 dark:text-slate-300">
                    {a.submitted_at
                      ? new Date(a.submitted_at).toLocaleString()
                      : "—"}
                  </span>
                  {a.duration_seconds != null && (
                    <span className="text-sm text-slate-400">
                      {Math.floor(a.duration_seconds / 60)}m{" "}
                      {a.duration_seconds % 60}s
                    </span>
                  )}
                </div>
                <ButtonLink
                  to={`/quizzes/${id}/results/${a.id}`}
                  variant="secondary"
                  size="sm"
                >
                  View
                </ButtonLink>
              </div>
            ))}
          </CardBody>
        </Card>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-slate-500">
            No attempts yet. Take the exam to see your history here.
          </p>
        </div>
      )}
    </div>
  );
}
