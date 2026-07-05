import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { getSupabase, type Tables } from "@ascent/supabase";
import { parseQuizJson, type Quiz } from "@ascent/core";

export type QuizRow = Tables<"quizzes">;
export type AttemptRow = Tables<"attempts">;

/** Public quiz listing (no answer content) from list_public_quizzes(). */
export interface PublicQuizSummary {
  id: string;
  title: string;
  owner_id: string;
  question_count: number;
  updated_at: string;
}

/** Quiz shape returned by get_exam_quiz() — the answer key is stripped. */
export interface SanitizedOption {
  id: string;
  text: string;
}
export interface SanitizedQuestion {
  id: string;
  type: "single" | "multi" | "trueFalse";
  prompt: string;
  points?: number;
  options: SanitizedOption[];
}
export interface SanitizedQuiz {
  title: string;
  description?: string;
  settings: {
    timeLimitSeconds?: number;
    passThreshold: number;
    shuffleQuestions?: boolean;
    shuffleOptions?: boolean;
  };
  questions: SanitizedQuestion[];
}

/** Per-question review snapshot stored on an attempt by submit_attempt(). */
export interface ReviewItem {
  questionId: string;
  correct: boolean;
  selectedOptionIds: string[];
  correctOptionIds: string[];
  explanation?: string | null;
}

export interface GradeResult {
  attemptId: string;
  scorePercent: number;
  passed: boolean;
  earnedPoints: number;
  totalPoints: number;
}

/** Parse an owned quiz row's content into the canonical Quiz, or null. */
export function rowToQuiz(row: QuizRow): Quiz | null {
  const result = parseQuizJson(row.content);
  return result.success ? result.data : null;
}

const keys = {
  myQuizzes: (userId: string) => ["quizzes", "mine", userId] as const,
  publicQuizzes: () => ["quizzes", "public"] as const,
  quiz: (id: string) => ["quizzes", id] as const,
  examQuiz: (id: string) => ["exam", id] as const,
  attempt: (id: string) => ["attempts", id] as const,
  quizAttempts: (quizId: string) => ["attempts", "quiz", quizId] as const,
};

// --- Quizzes ----------------------------------------------------------------

export function useMyQuizzes(userId: string | undefined) {
  return useQuery({
    queryKey: keys.myQuizzes(userId ?? "anon"),
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("quizzes")
        .select("*")
        .eq("owner_id", userId!)
        .order("updated_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

export function usePublicQuizzes() {
  return useQuery({
    queryKey: keys.publicQuizzes(),
    queryFn: async () => {
      const { data, error } = await getSupabase().rpc("list_public_quizzes");
      if (error) throw new Error(error.message);
      return (data ?? []) as PublicQuizSummary[];
    },
  });
}

/** Owner-only: full quiz row (for the editor / export). */
export function useQuiz(id: string | undefined) {
  return useQuery({
    queryKey: keys.quiz(id ?? "none"),
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("quizzes")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

/** Sanitized quiz for taking an exam (owner or public), without the answer key. */
export function useExamQuiz(id: string | undefined) {
  return useQuery({
    queryKey: keys.examQuiz(id ?? "none"),
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await getSupabase().rpc("get_exam_quiz", {
        p_quiz_id: id!,
      });
      if (error) throw new Error(error.message);
      return data as unknown as SanitizedQuiz;
    },
  });
}

export interface SaveQuizInput {
  quiz: Quiz;
  isPublic: boolean;
}

export function useCreateQuiz(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ quiz, isPublic }: SaveQuizInput) => {
      const { data, error } = await getSupabase()
        .from("quizzes")
        .insert({
          owner_id: ownerId,
          title: quiz.title,
          is_public: isPublic,
          schema_version: quiz.schemaVersion,
          content: quiz,
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.myQuizzes(ownerId) });
    },
  });
}

export function useUpdateQuiz(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      quiz,
      isPublic,
    }: SaveQuizInput & { id: string }) => {
      const { data, error } = await getSupabase()
        .from("quizzes")
        .update({
          title: quiz.title,
          is_public: isPublic,
          schema_version: quiz.schemaVersion,
          content: quiz,
        })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (row) => {
      void qc.invalidateQueries({ queryKey: keys.myQuizzes(ownerId) });
      void qc.invalidateQueries({ queryKey: keys.quiz(row.id) });
      void qc.invalidateQueries({ queryKey: keys.examQuiz(row.id) });
    },
  });
}

export function useDeleteQuiz(ownerId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await getSupabase()
        .from("quizzes")
        .delete()
        .eq("id", id);
      if (error) throw new Error(error.message);
      return id;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.myQuizzes(ownerId) });
    },
  });
}

// --- Attempts ---------------------------------------------------------------

export function useQuizAttempts(
  quizId: string | undefined,
  userId: string | undefined,
) {
  return useQuery({
    queryKey: keys.quizAttempts(quizId ?? "none"),
    enabled: !!quizId && !!userId,
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("attempts")
        .select("*")
        .eq("quiz_id", quizId!)
        .eq("user_id", userId!)
        .not("submitted_at", "is", null)
        .order("submitted_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

export function useAttempt(id: string | undefined) {
  return useQuery({
    queryKey: keys.attempt(id ?? "none"),
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from("attempts")
        .select("*")
        .eq("id", id!)
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

export interface SubmitAttemptInput {
  quizId: string;
  answers: Record<string, string[]>;
  durationSeconds: number;
}

/** Grade + persist an attempt server-side (answers never graded on the client). */
export function useSubmitAttempt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SubmitAttemptInput): Promise<GradeResult> => {
      const { data, error } = await getSupabase().rpc("submit_attempt", {
        p_quiz_id: input.quizId,
        p_answers: input.answers,
        p_duration: input.durationSeconds,
      });
      if (error) throw new Error(error.message);
      return data as unknown as GradeResult;
    },
    onSuccess: (_res, input) => {
      void qc.invalidateQueries({ queryKey: keys.quizAttempts(input.quizId) });
    },
  });
}
