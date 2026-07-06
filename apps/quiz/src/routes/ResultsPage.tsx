import { useParams } from "react-router-dom";
import { Card, CardBody, PageHeader, Spinner, cn } from "@ascent/ui";
import { ButtonLink } from "../components/ButtonLink";
import {
  useAttempt,
  useExamQuiz,
  parseReviewItems,
  type ReviewItem,
  type SanitizedQuestion,
} from "../lib/queries";

export function ResultsPage() {
  const { id, attemptId } = useParams();
  const attempt = useAttempt(attemptId);
  const exam = useExamQuiz(id);

  if (attempt.isLoading || exam.isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner className="size-7" />
      </div>
    );
  }

  if (!attempt.data || !exam.data) {
    return <p className="text-slate-500">This result could not be loaded.</p>;
  }

  const quiz = exam.data;
  const review = parseReviewItems(attempt.data.review);
  const byQuestion = new Map(review.map((r) => [r.questionId, r]));

  const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points ?? 1), 0);
  const earnedPoints = quiz.questions.reduce(
    (sum, q) => sum + (byQuestion.get(q.id)?.correct ? (q.points ?? 1) : 0),
    0,
  );
  const scorePercent = attempt.data.score_percent ?? 0;
  const passed = attempt.data.passed ?? false;

  return (
    <div>
      <PageHeader
        title={quiz.title}
        description="Exam results"
        actions={
          <>
            <ButtonLink to={`/quizzes/${id}/take`} variant="secondary">
              Retake
            </ButtonLink>
            <ButtonLink to="/" variant="secondary">
              Dashboard
            </ButtonLink>
          </>
        }
      />

      <div className="space-y-8">
        <Card>
          <CardBody className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="text-4xl font-bold tabular-nums">
                {Math.round(scorePercent)}%
              </div>
              <div className="space-y-1">
                <span
                  className={cn(
                    "inline-flex rounded-full px-3 py-1 text-sm font-semibold",
                    passed
                      ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                      : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
                  )}
                >
                  {passed ? "Passed" : "Not passed"}
                </span>
                <p className="text-sm text-slate-500">
                  {earnedPoints}/{totalPoints} points · pass mark{" "}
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

        <section className="space-y-5">
          <h2 className="text-lg font-semibold tracking-tight">Review</h2>
          <div className="space-y-6">
            {quiz.questions.map((q, i) => (
              <ReviewCard
                key={q.id}
                index={i}
                question={q}
                review={byQuestion.get(q.id)}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function ReviewCard({
  index,
  question,
  review,
}: {
  index: number;
  question: SanitizedQuestion;
  review: ReviewItem | undefined;
}) {
  const correct = review?.correct ?? false;
  const correctIds = new Set(review?.correctOptionIds ?? []);
  const chosenIds = new Set(review?.selectedOptionIds ?? []);

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white",
              correct ? "bg-green-600" : "bg-red-600",
            )}
          >
            {correct ? "✓" : "✕"}
          </span>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Question {index + 1}
            </p>
            <h3 className="font-medium leading-relaxed">{question.prompt}</h3>
          </div>
        </div>

        <ul className="space-y-2">
          {question.options.map((opt) => {
            const isCorrect = correctIds.has(opt.id);
            const chosen = chosenIds.has(opt.id);
            return (
              <li
                key={opt.id}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm",
                  isCorrect
                    ? "bg-green-50 text-green-800 dark:bg-green-950/50 dark:text-green-300"
                    : chosen
                      ? "bg-red-50 text-red-800 dark:bg-red-950/50 dark:text-red-300"
                      : "text-slate-600 dark:text-slate-300",
                )}
              >
                <span className="w-14 shrink-0 text-xs font-medium uppercase text-slate-400">
                  {isCorrect ? "Correct" : chosen ? "Yours" : ""}
                </span>
                {opt.text}
              </li>
            );
          })}
        </ul>

        {review?.explanation && (
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <span className="font-medium">Explanation: </span>
            {review.explanation}
          </p>
        )}
      </CardBody>
    </Card>
  );
}
