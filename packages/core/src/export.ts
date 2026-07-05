import type { Quiz } from "./schema";

/** Serialize a quiz to canonical, pretty-printed JSON for download/export. */
export function exportQuizJson(quiz: Quiz): string {
  return JSON.stringify(quiz, null, 2);
}
