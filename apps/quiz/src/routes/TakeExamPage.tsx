import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Card, CardBody, Spinner, cn } from "@ascent/ui";
import {
  useExamQuiz,
  useSubmitAttempt,
  type SanitizedQuiz,
  type SanitizedQuestion,
  type SanitizedOption,
} from "../lib/queries";
import { ErrorBanner } from "../components/form";

export function TakeExamPage() {
  const { id } = useParams();
  const examQuery = useExamQuiz(id);

  if (examQuery.isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Spinner className="size-7" />
      </div>
    );
  }

  if (examQuery.error || !examQuery.data || !id) {
    return (
      <p className="text-slate-500">
        This quiz couldn't be loaded{" "}
        {examQuery.error ? `(${(examQuery.error as Error).message})` : ""}.
      </p>
    );
  }

  return <ExamRunner quiz={examQuery.data} quizId={id} />;
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function prepareQuestions(quiz: SanitizedQuiz): SanitizedQuestion[] {
  const questions = quiz.settings.shuffleQuestions
    ? shuffle(quiz.questions)
    : quiz.questions;
  if (!quiz.settings.shuffleOptions) return [...questions];
  return questions.map((q) => ({ ...q, options: shuffle(q.options) }));
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Spoken form for screen readers, e.g. "1 minute 5 seconds".
function spokenTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  const parts: string[] = [];
  if (m > 0) parts.push(`${m} minute${m === 1 ? "" : "s"}`);
  if (s > 0 || m === 0) parts.push(`${s} second${s === 1 ? "" : "s"}`);
  return parts.join(" ");
}

// Announce remaining time at these thresholds only — not every tick, which
// would spam a screen reader.
const TIME_ANNOUNCE_THRESHOLDS = [300, 120, 60, 30, 10];

function ExamRunner({ quiz, quizId }: { quiz: SanitizedQuiz; quizId: string }) {
  const navigate = useNavigate();
  const submit = useSubmitAttempt();

  const questions = useMemo(() => prepareQuestions(quiz), [quiz]);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(
    quiz.settings.timeLimitSeconds ?? null,
  );
  const [timeAnnouncement, setTimeAnnouncement] = useState("");

  const startRef = useRef(Date.now());
  const submittedRef = useRef(false);
  const announcedRef = useRef<Set<number>>(new Set());

  async function handleSubmit() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const durationSeconds = Math.round((Date.now() - startRef.current) / 1000);
    try {
      const result = await submit.mutateAsync({
        quizId,
        answers,
        durationSeconds,
      });
      navigate(`/quizzes/${quizId}/results/${result.attemptId}`, {
        replace: true,
      });
    } catch {
      submittedRef.current = false;
    }
  }

  useEffect(() => {
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      setTimeAnnouncement("Time is up. Submitting your exam.");
      void handleSubmit();
      return;
    }
    const timer = setTimeout(() => setTimeLeft((s) => (s ?? 1) - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  // Announce remaining time at milestones (5m/2m/1m/30s/10s), once each.
  useEffect(() => {
    if (timeLeft === null) return;
    if (
      TIME_ANNOUNCE_THRESHOLDS.includes(timeLeft) &&
      !announcedRef.current.has(timeLeft)
    ) {
      announcedRef.current.add(timeLeft);
      setTimeAnnouncement(`${spokenTime(timeLeft)} remaining.`);
    }
  }, [timeLeft]);

  const question = questions[current]!;
  const answeredCount = questions.filter(
    (q) => (answers[q.id]?.length ?? 0) > 0,
  ).length;

  // Submissions can fail (network, auth, RLS). Surface it so the attempt isn't
  // silently lost — the answers stay in state, so the user can just retry.
  const submitErrorMessage =
    submit.error instanceof Error && submit.error.message
      ? submit.error.message
      : "Something went wrong submitting your exam.";

  function setAnswer(optionId: string) {
    setAnswers((prev) => {
      if (question.type === "multi") {
        const cur = prev[question.id] ?? [];
        const next = cur.includes(optionId)
          ? cur.filter((o) => o !== optionId)
          : [...cur, optionId];
        return { ...prev, [question.id]: next };
      }
      return { ...prev, [question.id]: [optionId] };
    });
  }

  function toggleFlag() {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(question.id)) next.delete(question.id);
      else next.add(question.id);
      return next;
    });
  }

  return (
    <div className="space-y-8">
      {/* Visually-hidden live region: announces timer milestones + time-up. */}
      <p className="sr-only" role="status" aria-live="polite">
        {timeAnnouncement}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight">{quiz.title}</h1>
          <p className="text-sm text-slate-500">
            {answeredCount} of {questions.length} answered
          </p>
        </div>
        <div className="flex items-center gap-3">
          {timeLeft !== null && (
            <span
              role="timer"
              aria-label={`Time remaining: ${spokenTime(timeLeft)}`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono text-sm font-semibold",
                timeLeft <= 30
                  ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
              )}
            >
              {timeLeft <= 30 && (
                <span aria-hidden="true" title="Time almost up">
                  ⚠
                </span>
              )}
              {formatTime(timeLeft)}
            </span>
          )}
          {confirming ? (
            <span className="flex items-center gap-2">
              {/* Move focus to the confirm action when it appears. */}
              <Button autoFocus onClick={handleSubmit} disabled={submit.isPending}>
                {submit.isPending ? "Submitting…" : "Confirm submit"}
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Keep going
              </Button>
            </span>
          ) : (
            <Button variant="secondary" onClick={() => setConfirming(true)}>
              Submit exam
            </Button>
          )}
        </div>
      </div>

      {submit.isError && (
        <ErrorBanner
          message={`${submitErrorMessage} Your answers are still here — press “Submit exam” to try again.`}
        />
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_240px]">
        <Card>
          <CardBody className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Question {current + 1} of {questions.length} ·{" "}
                  {question.type === "multi"
                    ? "select all that apply"
                    : "select one"}
                </p>
                <h2
                  id={`prompt-${question.id}`}
                  className="text-lg font-medium leading-relaxed"
                >
                  {question.prompt}
                </h2>
              </div>
              <button
                type="button"
                onClick={toggleFlag}
                className={cn(
                  "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium",
                  flagged.has(question.id)
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    : "bg-slate-100 text-slate-500 dark:bg-slate-800",
                )}
              >
                {flagged.has(question.id) ? "★ Flagged" : "☆ Flag"}
              </button>
            </div>

            <div
              className="space-y-3"
              role={question.type === "multi" ? "group" : "radiogroup"}
              aria-labelledby={`prompt-${question.id}`}
            >
              {question.options.map((opt) => (
                <OptionRow
                  key={opt.id}
                  option={opt}
                  type={question.type}
                  name={question.id}
                  selected={(answers[question.id] ?? []).includes(opt.id)}
                  onSelect={() => setAnswer(opt.id)}
                />
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-5 dark:border-slate-800">
              <Button
                variant="ghost"
                disabled={current === 0}
                onClick={() => setCurrent((c) => c - 1)}
              >
                ← Previous
              </Button>
              <Button
                variant="ghost"
                disabled={current === questions.length - 1}
                onClick={() => setCurrent((c) => c + 1)}
              >
                Next →
              </Button>
            </div>
          </CardBody>
        </Card>

        <QuestionMap
          questions={questions}
          answers={answers}
          flagged={flagged}
          current={current}
          onJump={setCurrent}
        />
      </div>
    </div>
  );
}

function OptionRow({
  option,
  type,
  name,
  selected,
  onSelect,
}: {
  option: SanitizedOption;
  type: SanitizedQuestion["type"];
  name: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-colors",
        selected
          ? "border-brand-500 bg-brand-50 dark:bg-brand-950"
          : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800",
      )}
    >
      <input
        type={type === "multi" ? "checkbox" : "radio"}
        // Shared name groups the radios so arrow keys move between options
        // and screen readers announce "N of M".
        name={name}
        className="size-4"
        checked={selected}
        onChange={onSelect}
      />
      <span>{option.text}</span>
    </label>
  );
}

function QuestionMap({
  questions,
  answers,
  flagged,
  current,
  onJump,
}: {
  questions: SanitizedQuestion[];
  answers: Record<string, string[]>;
  flagged: Set<string>;
  current: number;
  onJump: (index: number) => void;
}) {
  return (
    <Card className="h-fit">
      <CardBody className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Questions
        </p>
        <div className="grid grid-cols-5 gap-2.5">
          {questions.map((q, i) => {
            const answered = (answers[q.id]?.length ?? 0) > 0;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onJump(i)}
                className={cn(
                  "relative grid h-9 place-items-center rounded-md text-sm font-medium",
                  i === current
                    ? "ring-2 ring-brand-500"
                    : "ring-1 ring-inset ring-slate-200 dark:ring-slate-700",
                  answered
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-300",
                )}
              >
                {i + 1}
                {flagged.has(q.id) && (
                  <span className="absolute -right-1 -top-1 text-amber-500">
                    ★
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}
