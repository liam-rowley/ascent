import { describe, it, expect } from "vitest";
import { parseQuizJson } from "./import";
import { gradeAttempt } from "./grade";
import type { Quiz } from "./schema";

function quiz(raw: unknown): Quiz {
  const r = parseQuizJson(raw);
  if (!r.success) throw new Error(r.errors.join("; "));
  return r.data;
}

const single = (passThreshold = 50) =>
  quiz({
    schemaVersion: "1",
    title: "Single",
    settings: { passThreshold },
    questions: [
      {
        id: "q1",
        type: "single",
        prompt: "Pick B",
        options: [
          { id: "a", text: "A", correct: false },
          { id: "b", text: "B", correct: true },
        ],
      },
    ],
  });

const multi = () =>
  quiz({
    schemaVersion: "1",
    title: "Multi",
    settings: { passThreshold: 50 },
    questions: [
      {
        id: "q1",
        type: "multi",
        prompt: "Pick A and B",
        options: [
          { id: "a", text: "A", correct: true },
          { id: "b", text: "B", correct: true },
          { id: "c", text: "C", correct: false },
        ],
      },
    ],
  });

const weighted = (passThreshold: number) =>
  quiz({
    schemaVersion: "1",
    title: "Weighted",
    settings: { passThreshold },
    questions: [
      {
        id: "q1",
        type: "single",
        prompt: "3 points",
        points: 3,
        options: [
          { id: "a", text: "A", correct: true },
          { id: "b", text: "B", correct: false },
        ],
      },
      {
        id: "q2",
        type: "single",
        prompt: "1 point",
        points: 1,
        options: [
          { id: "a", text: "A", correct: true },
          { id: "b", text: "B", correct: false },
        ],
      },
    ],
  });

describe("gradeAttempt", () => {
  it("scores a fully correct single-choice attempt as 100% and passed", () => {
    const result = gradeAttempt(single(), { q1: ["b"] });
    expect(result.scorePercent).toBe(100);
    expect(result.passed).toBe(true);
    expect(result.earnedPoints).toBe(result.totalPoints);
    expect(result.questionResults[0]!.correct).toBe(true);
  });

  it("marks a single-choice question wrong when the wrong option is selected", () => {
    const result = gradeAttempt(single(), { q1: ["a"] });
    expect(result.scorePercent).toBe(0);
    expect(result.passed).toBe(false);
    expect(result.questionResults[0]!.correct).toBe(false);
  });

  it("grades a multi-select correct only when all and only correct options are selected", () => {
    const result = gradeAttempt(multi(), { q1: ["a", "b"] });
    expect(result.questionResults[0]!.correct).toBe(true);
  });

  it("marks a multi-select wrong when the selection is only partial", () => {
    const result = gradeAttempt(multi(), { q1: ["a"] });
    expect(result.questionResults[0]!.correct).toBe(false);
  });

  it("marks a multi-select wrong when an incorrect option is also selected", () => {
    const result = gradeAttempt(multi(), { q1: ["a", "b", "c"] });
    expect(result.questionResults[0]!.correct).toBe(false);
  });

  it("weights the score by each question's points", () => {
    const result = gradeAttempt(weighted(70), { q1: ["a"], q2: ["b"] });
    expect(result.earnedPoints).toBe(3);
    expect(result.totalPoints).toBe(4);
    expect(result.scorePercent).toBe(75);
    expect(result.passed).toBe(true);
  });

  it("does not pass when the score is below the threshold", () => {
    const result = gradeAttempt(weighted(80), { q1: ["a"], q2: ["b"] });
    expect(result.scorePercent).toBe(75);
    expect(result.passed).toBe(false);
  });

  it("treats an unanswered question as incorrect", () => {
    const result = gradeAttempt(single(), {});
    expect(result.questionResults[0]!.correct).toBe(false);
    expect(result.questionResults[0]!.selectedOptionIds).toEqual([]);
  });

  it("reports the correct option ids for review", () => {
    const result = gradeAttempt(multi(), { q1: ["a"] });
    expect(result.questionResults[0]!.correctOptionIds.sort()).toEqual([
      "a",
      "b",
    ]);
  });
});
