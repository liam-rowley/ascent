import { z } from "zod";

/** Canonical, versioned quiz format shared across apps and used for import/export. */

export const questionTypeSchema = z.enum(["single", "multi", "trueFalse"]);
export type QuestionType = z.infer<typeof questionTypeSchema>;

export const optionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  correct: z.boolean(),
});

export const questionSchema = z.object({
  id: z.string().min(1),
  type: questionTypeSchema,
  prompt: z.string().min(1),
  explanation: z.string().optional(),
  points: z.number().int().positive().default(1),
  options: z.array(optionSchema).min(2),
});

export const quizSettingsSchema = z.object({
  timeLimitSeconds: z.number().int().positive().optional(),
  passThreshold: z.number().min(0).max(100),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
});

export const quizSchemaV1 = z.object({
  schemaVersion: z.literal("1"),
  title: z.string().min(1),
  description: z.string().optional(),
  settings: quizSettingsSchema,
  questions: z.array(questionSchema).min(1),
});

export type Quiz = z.output<typeof quizSchemaV1>;
export type QuizInput = z.input<typeof quizSchemaV1>;
export type Question = z.output<typeof questionSchema>;
export type QuizOption = z.output<typeof optionSchema>;
export type QuizSettings = z.output<typeof quizSettingsSchema>;

/**
 * Cross-field rules the flat Zod schema can't express: correct-option counts
 * per question type, true/false arity, and unique ids. Returns human-readable
 * error strings (empty when the quiz is semantically valid).
 */
export function checkQuizSemantics(quiz: Quiz): string[] {
  const errors: string[] = [];
  const seenQuestionIds = new Set<string>();

  for (const q of quiz.questions) {
    if (seenQuestionIds.has(q.id)) {
      errors.push(`Duplicate question id "${q.id}"`);
    }
    seenQuestionIds.add(q.id);

    const correctCount = q.options.filter((o) => o.correct).length;
    if (q.type === "single" || q.type === "trueFalse") {
      if (correctCount !== 1) {
        errors.push(`Question "${q.id}" must have exactly one correct option`);
      }
    } else if (correctCount < 1) {
      errors.push(`Question "${q.id}" must have at least one correct option`);
    }

    if (q.type === "trueFalse" && q.options.length !== 2) {
      errors.push(`True/false question "${q.id}" must have exactly two options`);
    }

    const seenOptionIds = new Set<string>();
    for (const o of q.options) {
      if (seenOptionIds.has(o.id)) {
        errors.push(`Duplicate option id "${o.id}" in question "${q.id}"`);
      }
      seenOptionIds.add(o.id);
    }
  }

  return errors;
}

/** JSON Schema representation of the quiz format, for external validation tools. */
export function quizJsonSchema(): Record<string, unknown> {
  return z.toJSONSchema(quizSchemaV1) as Record<string, unknown>;
}
