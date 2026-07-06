import { Card, CardBody } from "@ascent/ui";
import { ButtonLink } from "./ButtonLink";
import type { PublicQuizSummary } from "../lib/queries";

export function PublicQuizCard({ quiz }: { quiz: PublicQuizSummary }) {
  return (
    <Card className="flex h-full flex-col">
      <CardBody className="flex h-full flex-col gap-4">
        <div className="space-y-1.5">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">
            {quiz.title}
          </h3>
          <p className="text-sm leading-relaxed text-slate-500">
            {quiz.question_count}{" "}
            {quiz.question_count === 1 ? "question" : "questions"}
          </p>
        </div>
        <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800">
          <ButtonLink to={`/quizzes/${quiz.id}/take`} size="sm">
            Take exam
          </ButtonLink>
        </div>
      </CardBody>
    </Card>
  );
}
