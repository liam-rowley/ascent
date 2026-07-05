import { Card, CardBody } from "@ascent/ui";
import { ButtonLink } from "./ButtonLink";
import type { PublicQuizSummary } from "../lib/queries";

export function PublicQuizCard({ quiz }: { quiz: PublicQuizSummary }) {
  return (
    <Card className="flex h-full flex-col">
      <CardBody className="flex h-full flex-col gap-3">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
          {quiz.title}
        </h3>
        <p className="text-sm text-slate-500">
          {quiz.question_count}{" "}
          {quiz.question_count === 1 ? "question" : "questions"}
        </p>
        <div className="mt-auto pt-2">
          <ButtonLink to={`/quizzes/${quiz.id}/take`} size="sm">
            Take exam
          </ButtonLink>
        </div>
      </CardBody>
    </Card>
  );
}
