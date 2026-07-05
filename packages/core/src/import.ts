import { z } from "zod";
import { quizSchemaV1, checkQuizSemantics, type Quiz } from "./schema";

export type ParseResult =
  | { success: true; data: Quiz }
  | { success: false; errors: string[] };

/**
 * Parse and validate a quiz from a JSON string or a plain object.
 * Runs the Zod shape check followed by cross-field semantic rules.
 */
export function parseQuizJson(input: string | unknown): ParseResult {
  let raw: unknown = input;

  if (typeof input === "string") {
    try {
      raw = JSON.parse(input);
    } catch (e) {
      return {
        success: false,
        errors: [`Invalid JSON: ${(e as Error).message}`],
      };
    }
  }

  const parsed = quizSchemaV1.safeParse(raw);
  if (!parsed.success) {
    return { success: false, errors: formatIssues(parsed.error) };
  }

  const semanticErrors = checkQuizSemantics(parsed.data);
  if (semanticErrors.length > 0) {
    return { success: false, errors: semanticErrors };
  }

  return { success: true, data: parsed.data };
}

function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}
