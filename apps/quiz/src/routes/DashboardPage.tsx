import { useAuth } from "@ascent/supabase";
import { parseQuizJson } from "@ascent/core";
import { Button, Spinner } from "@ascent/ui";
import { ButtonLink } from "../components/ButtonLink";
import { QuizCard } from "../components/QuizCard";
import { PublicQuizCard } from "../components/PublicQuizCard";
import { SAMPLE_QUIZZES } from "../samples/sampleQuizzes";
import {
  useCreateQuiz,
  useDeleteQuiz,
  useMyQuizzes,
  usePublicQuizzes,
  type QuizRow,
} from "../lib/queries";

export function DashboardPage() {
  const { user } = useAuth();
  const userId = user!.id;

  const myQuizzes = useMyQuizzes(userId);
  const publicQuizzes = usePublicQuizzes();
  const createQuiz = useCreateQuiz(userId);
  const deleteQuiz = useDeleteQuiz(userId);

  async function loadSample() {
    const sample = SAMPLE_QUIZZES[0];
    if (!sample) return;
    const parsed = parseQuizJson(sample);
    if (parsed.success) {
      await createQuiz.mutateAsync({ quiz: parsed.data, isPublic: false });
    }
  }

  return (
    <div className="space-y-10">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My quizzes</h1>
          <p className="text-sm text-slate-500">
            Create, import, and take your exams.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink to="/quizzes/new">Create quiz</ButtonLink>
          <ButtonLink to="/import" variant="secondary">
            Import JSON
          </ButtonLink>
        </div>
      </section>

      <section>
        {myQuizzes.isLoading ? (
          <Loading />
        ) : myQuizzes.error ? (
          <ErrorText message={(myQuizzes.error as Error).message} />
        ) : myQuizzes.data && myQuizzes.data.length > 0 ? (
          <Grid rows={myQuizzes.data} owned onDelete={deleteQuiz.mutate} />
        ) : (
          <EmptyState onLoadSample={loadSample} loading={createQuiz.isPending} />
        )}
      </section>

      {publicQuizzes.data && publicQuizzes.data.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Public quizzes</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {publicQuizzes.data.map((quiz) => (
              <PublicQuizCard key={quiz.id} quiz={quiz} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Grid({
  rows,
  owned,
  onDelete,
}: {
  rows: QuizRow[];
  owned: boolean;
  onDelete?: (id: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row) => (
        <QuizCard key={row.id} row={row} owned={owned} onDelete={onDelete} />
      ))}
    </div>
  );
}

function EmptyState({
  onLoadSample,
  loading,
}: {
  onLoadSample: () => void;
  loading: boolean;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
      <p className="text-slate-600 dark:text-slate-300">
        You don't have any quizzes yet.
      </p>
      <p className="mt-1 text-sm text-slate-500">
        Create one, import a JSON file, or start with a sample.
      </p>
      <div className="mt-5 flex justify-center gap-2">
        <ButtonLink to="/quizzes/new">Create quiz</ButtonLink>
        <Button variant="secondary" onClick={onLoadSample} disabled={loading}>
          {loading ? "Loading…" : "Load sample quiz"}
        </Button>
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="grid place-items-center py-16">
      <Spinner className="size-7" />
    </div>
  );
}

function ErrorText({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
      {message}
    </div>
  );
}
