import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { getSupabase, type Tables } from "@ascent/supabase";
import { parseQuizJson, type Quiz } from "@ascent/core";

export type QuizRow = Tables<"quizzes">;
export type AttemptRow = Tables<"attempts">;

/** Parse a stored quiz row's content into the canonical Quiz, or null if invalid. */
export function rowToQuiz(row: QuizRow): Quiz | null {
  const result = parseQuizJson(row.content);
  return result.success ? result.data : null;
}

const keys = {
  myQuizzes: (userId: string) => ["quizzes", "mine", userId] as const,
  publicQuizzes: () => ["quizzes", "public"] as const,
  quiz: (id: string) => ["quizzes", id] as const,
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

export function usePublicQuizzes(excludeOwnerId: string | undefined) {
  return useQuery({
    queryKey: keys.publicQuizzes(),
    queryFn: async () => {
      let query = getSupabase()
        .from("quizzes")
        .select("*")
        .eq("is_public", true)
        .order("updated_at", { ascending: false });
      if (excludeOwnerId) query = query.neq("owner_id", excludeOwnerId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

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
  scorePercent: number;
  passed: boolean;
  durationSeconds: number;
}

export function useSubmitAttempt(userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SubmitAttemptInput) => {
      const { data, error } = await getSupabase()
        .from("attempts")
        .insert({
          user_id: userId,
          quiz_id: input.quizId,
          submitted_at: new Date().toISOString(),
          score_percent: input.scorePercent,
          passed: input.passed,
          duration_seconds: input.durationSeconds,
          answers: input.answers,
        })
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (row) => {
      void qc.invalidateQueries({ queryKey: keys.quizAttempts(row.quiz_id) });
    },
  });
}
