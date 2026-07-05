import { useParams } from "react-router-dom";
import { gradeAttempt, type Question } from "@ascent/core";
import { Card, CardBody, Spinner, cn } from "@ascent/ui";
import { ButtonLink } from "../components/ButtonLink";
import { rowToQuiz, useAttempt, useQuiz } from "../lib/queries";

export function ResultsPage() {
  const { id, attemptId } = useParams();
  const attempt = useAttempt(attemptId);
  const quizQuery = useQuiz(id);

  if (attempt.isLoading || quizQuery.isLoading) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner className="size-7" />
      </div>
    );
  }

  const quiz = quizQuery.data ? rowToQuiz(quizQuery.data) : null;
  if (!quiz || !attempt.data) {
    return <p className="text-slate-500">This result could not be loaded.</p>;
  }

  const answers = (attempt.data.answers ?? {}) as unknown as Record<
    string,
    string[]
  >;
  const result = gradeAttempt(quiz, answers);
  const byQuestion = new Map(
    result.questionResults.map((r) => [r.questionId, r]),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{quiz.title}</h1>
          <p className="text-sm text-slate-500">Exam results</p>
        </div>
        <div className="flex gap-2">
          <ButtonLink to={`/quizzes/${id}/take`} variant="secondary">
            Retake
          </ButtonLink>
          <ButtonLink to="/" variant="secondary">
            Dashboard
          </ButtonLink>
        </div>
      </div>

      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="text-4xl font-bold tabular-nums">
              {Math.round(result.scorePercent)}%
            </div>
            <div>
              <span
                className={cn(
                  "inline-flex rounded-full px-3 py-1 text-sm font-semibold",
                  result.passed
                    ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                    : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
                )}
              >
                {result.passed ? "Passed" : "Not passed"}
              </span>
              <p className="mt-1 text-sm text-slate-500">
                {result.earnedPoints}/{result.totalPoints} points · pass mark{" "}
                {quiz.settings.passThreshold}%
              </p>
            </div>
          </div>
          {attempt.data.duration_seconds != null && (
            <p className="text-sm text-slate-500">
              Time taken: {Math.floor(attempt.data.duration_seconds / 60)}m{" "}
              {attempt.data.duration_seconds % 60}s
            </p>
          )}
        </CardBody>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Review</h2>
        {quiz.questions.map((q, i) => (
          <ReviewCard
            key={q.id}
            index={i}
            question={q}
            selectedOptionIds={byQuestion.get(q.id)?.selectedOptionIds ?? []}
            correct={byQuestion.get(q.id)?.correct ?? false}
          />
        ))}
      </div>
    </div>
  );
}

function ReviewCard({
  index,
  question,
  selectedOptionIds,
  correct,
}: {
  index: number;
  question: Question;
  selectedOptionIds: string[];
  correct: boolean;
}) {
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-start gap-2">
          <span
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white",
              correct ? "bg-green-600" : "bg-red-600",
            )}
          >
            {correct ? "✓" : "✕"}
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Question {index + 1}
            </p>
            <h3 className="font-medium">{question.prompt}</h3>
          </div>
        </div>

        <ul className="space-y-1.5">
          {question.options.map((opt) => {
            const chosen = selectedOptionIds.includes(opt.id);
            return (
              <li
                key={opt.id}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm",
                  opt.correct
                    ? "bg-green-50 text-green-800 dark:bg-green-950/50 dark:text-green-300"
                    : chosen
                      ? "bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300"
                      : "text-slate-600 dark:text-slate-300",
                )}
              >
                <span className="w-14 shrink-0 text-xs font-medium uppercase text-slate-400">
                  {opt.correct ? "Correct" : chosen ? "Yours" : ""}
                </span>
                {opt.text}
              </li>
            );
          })}
        </ul>

        {question.explanation && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <span className="font-medium">Explanation: </span>
            {question.explanation}
          </p>
        )}
      </CardBody>
    </Card>
  );
}
