import { describe, it, expect } from "vitest";
import { parseQuizJson } from "./import";
import { exportQuizJson } from "./export";

const raw = {
  schemaVersion: "1",
  title: "Exportable",
  description: "Round-trip me.",
  settings: { timeLimitSeconds: 300, passThreshold: 60 },
  questions: [
    {
      id: "q1",
      type: "single",
      prompt: "Pick B",
      explanation: "Because.",
      options: [
        { id: "a", text: "A", correct: false },
        { id: "b", text: "B", correct: true },
      ],
    },
  ],
};

describe("exportQuizJson", () => {
  it("serializes a quiz to a JSON string", () => {
    const parsed = parseQuizJson(raw);
    if (!parsed.success) throw new Error(parsed.errors.join("; "));
    const json = exportQuizJson(parsed.data);
    expect(typeof json).toBe("string");
    expect(JSON.parse(json).title).toBe("Exportable");
  });

  it("round-trips through parse -> export -> parse", () => {
    const first = parseQuizJson(raw);
    if (!first.success) throw new Error(first.errors.join("; "));
    const json = exportQuizJson(first.data);
    const second = parseQuizJson(json);
    expect(second.success).toBe(true);
    if (second.success) expect(second.data).toEqual(first.data);
  });
});
