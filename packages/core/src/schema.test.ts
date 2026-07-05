import { describe, it, expect } from "vitest";
import { parseQuizJson } from "./import";

const validQuiz = {
  schemaVersion: "1",
  title: "Sample Exam",
  description: "A short sample.",
  settings: { timeLimitSeconds: 600, passThreshold: 70 },
  questions: [
    {
      id: "q1",
      type: "single",
      prompt: "2 + 2 = ?",
      explanation: "Basic arithmetic.",
      points: 2,
      options: [
        { id: "a", text: "3", correct: false },
        { id: "b", text: "4", correct: true },
      ],
    },
    {
      id: "q2",
      type: "multi",
      prompt: "Which are primes?",
      options: [
        { id: "a", text: "2", correct: true },
        { id: "b", text: "3", correct: true },
        { id: "c", text: "4", correct: false },
      ],
    },
  ],
};

describe("parseQuizJson", () => {
  it("accepts a valid quiz object", () => {
    const result = parseQuizJson(validQuiz);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Sample Exam");
      expect(result.data.questions).toHaveLength(2);
    }
  });

  it("accepts a valid quiz JSON string", () => {
    const result = parseQuizJson(JSON.stringify(validQuiz));
    expect(result.success).toBe(true);
  });

  it("applies defaults for optional settings and points", () => {
    const result = parseQuizJson({ ...validQuiz, settings: { passThreshold: 50 } });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.settings.shuffleQuestions).toBe(false);
      expect(result.data.settings.shuffleOptions).toBe(false);
      // q2 omits points -> defaults to 1
      expect(result.data.questions[1]!.points).toBe(1);
    }
  });

  it("rejects invalid JSON strings", () => {
    const result = parseQuizJson("{ not json");
    expect(result.success).toBe(false);
    if (!result.success) expect(result.errors.join(" ")).toMatch(/json/i);
  });

  it("rejects a quiz with an empty title", () => {
    const result = parseQuizJson({ ...validQuiz, title: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a quiz with no questions", () => {
    const result = parseQuizJson({ ...validQuiz, questions: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a passThreshold outside 0-100", () => {
    const result = parseQuizJson({
      ...validQuiz,
      settings: { passThreshold: 150 },
    });
    expect(result.success).toBe(false);
  });

  it("rejects a single-choice question without exactly one correct option", () => {
    const result = parseQuizJson({
      ...validQuiz,
      questions: [
        {
          id: "q1",
          type: "single",
          prompt: "Pick one",
          options: [
            { id: "a", text: "A", correct: true },
            { id: "b", text: "B", correct: true },
          ],
        },
      ],
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.errors.join(" ")).toMatch(/exactly one correct/i);
  });

  it("rejects a multi-select question with no correct option", () => {
    const result = parseQuizJson({
      ...validQuiz,
      questions: [
        {
          id: "q1",
          type: "multi",
          prompt: "Pick some",
          options: [
            { id: "a", text: "A", correct: false },
            { id: "b", text: "B", correct: false },
          ],
        },
      ],
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.errors.join(" ")).toMatch(/at least one correct/i);
  });

  it("rejects a true/false question that does not have exactly two options", () => {
    const result = parseQuizJson({
      ...validQuiz,
      questions: [
        {
          id: "q1",
          type: "trueFalse",
          prompt: "The sky is blue.",
          options: [
            { id: "t", text: "True", correct: true },
            { id: "f", text: "False", correct: false },
            { id: "x", text: "Maybe", correct: false },
          ],
        },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects duplicate question ids", () => {
    const result = parseQuizJson({
      ...validQuiz,
      questions: [validQuiz.questions[0], validQuiz.questions[0]],
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.errors.join(" ")).toMatch(/duplicate/i);
  });
});
