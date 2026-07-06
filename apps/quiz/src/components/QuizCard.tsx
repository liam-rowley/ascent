import { useState } from "react";
import { exportQuizJson } from "@ascent/core";
import { Button, Card, CardBody } from "@ascent/ui";
import { ButtonLink } from "./ButtonLink";
import { rowToQuiz, type QuizRow } from "../lib/queries";
import { downloadTextFile, slugify } from "../lib/download";

export function QuizCard({
  row,
  owned,
  onDelete,
}: {
  row: QuizRow;
  owned: boolean;
  onDelete?: (id: string) => void;
}) {
  const quiz = rowToQuiz(row);
  const [confirming, setConfirming] = useState(false);

  function handleExport() {
    if (!quiz) return;
    downloadTextFile(`${slugify(row.title)}.json`, exportQuizJson(quiz));
  }

  return (
    <Card className="flex h-full flex-col">
      <CardBody className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            {row.title}
          </h3>
          {row.is_public && (
            <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              Public
            </span>
          )}
        </div>

        {quiz ? (
          <p className="text-sm leading-relaxed text-slate-500">
            {quiz.questions.length}{" "}
            {quiz.questions.length === 1 ? "question" : "questions"} · pass{" "}
            {quiz.settings.passThreshold}%
            {quiz.settings.timeLimitSeconds
              ? ` · ${Math.round(quiz.settings.timeLimitSeconds / 60)} min`
              : " · untimed"}
          </p>
        ) : (
          <p className="text-sm text-red-600">Quiz content is invalid.</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <ButtonLink to={`/quizzes/${row.id}/take`} size="sm">
            Take exam
          </ButtonLink>
          {owned && (
            <>
              <ButtonLink
                to={`/quizzes/${row.id}/edit`}
                variant="secondary"
                size="sm"
              >
                Edit
              </ButtonLink>
              <ButtonLink
                to={`/quizzes/${row.id}/history`}
                variant="secondary"
                size="sm"
              >
                History
              </ButtonLink>
              <Button variant="ghost" size="sm" onClick={handleExport}>
                Export
              </Button>
              {onDelete &&
                (confirming ? (
                  <span className="inline-flex items-center gap-1">
                    <Button
                      autoFocus
                      variant="danger"
                      size="sm"
                      onClick={() => onDelete(row.id)}
                    >
                      Confirm
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirming(false)}
                    >
                      Cancel
                    </Button>
                  </span>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600"
                    onClick={() => setConfirming(true)}
                  >
                    Delete
                  </Button>
                ))}
            </>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
