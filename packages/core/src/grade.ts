import type { Quiz } from "./schema";

/** Map of question id -> selected option ids. */
export type AttemptAnswers = Record<string, string[]>;

export interface QuestionResult {
  questionId: string;
  correct: boolean;
  selectedOptionIds: string[];
  correctOptionIds: string[];
}

export interface GradeResult {
  earnedPoints: number;
  totalPoints: number;
  /** 0–100, earnedPoints / totalPoints. */
  scorePercent: number;
  passed: boolean;
  questionResults: QuestionResult[];
}

/**
 * Grade an attempt against a quiz. A question is correct only when the set of
 * selected options exactly matches the set of correct options (all-or-nothing,
 * including multi-select). Score is points-weighted; passed compares the
 * percentage against the quiz's pass threshold.
 */
export function gradeAttempt(quiz: Quiz, answers: AttemptAnswers): GradeResult {
  let earnedPoints = 0;
  let totalPoints = 0;
  const questionResults: QuestionResult[] = [];

  for (const q of quiz.questions) {
    totalPoints += q.points;
    const correctOptionIds = q.options
      .filter((o) => o.correct)
      .map((o) => o.id);
    const selectedOptionIds = answers[q.id] ?? [];
    const correct = setEquals(selectedOptionIds, correctOptionIds);
    if (correct) earnedPoints += q.points;
    questionResults.push({
      questionId: q.id,
      correct,
      selectedOptionIds,
      correctOptionIds,
    });
  }

  const scorePercent =
    totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
  const passed = scorePercent >= quiz.settings.passThreshold;

  return { earnedPoints, totalPoints, scorePercent, passed, questionResults };
}

function setEquals(a: string[], b: string[]): boolean {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const x of setA) if (!setB.has(x)) return false;
  return true;
}
