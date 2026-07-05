import type { QuizInput } from "@ascent/core";

/** Ready-to-import demo quizzes (validated on import like any external file). */
export const SAMPLE_QUIZZES: QuizInput[] = [
  {
    schemaVersion: "1",
    title: "Web Fundamentals — Sample Exam",
    description:
      "A short sample certification-style exam covering HTML, CSS, and HTTP.",
    settings: {
      timeLimitSeconds: 300,
      passThreshold: 70,
      shuffleQuestions: false,
      shuffleOptions: true,
    },
    questions: [
      {
        id: "q-html-semantics",
        type: "single",
        prompt: "Which element best represents the main content of a page?",
        explanation:
          "<main> represents the dominant content of the document body.",
        points: 1,
        options: [
          { id: "o1", text: "<section>", correct: false },
          { id: "o2", text: "<main>", correct: true },
          { id: "o3", text: "<div>", correct: false },
          { id: "o4", text: "<article>", correct: false },
        ],
      },
      {
        id: "q-http-methods",
        type: "multi",
        prompt: "Which HTTP methods are considered idempotent?",
        explanation:
          "GET, PUT, and DELETE are idempotent; POST is not guaranteed to be.",
        points: 2,
        options: [
          { id: "o1", text: "GET", correct: true },
          { id: "o2", text: "POST", correct: false },
          { id: "o3", text: "PUT", correct: true },
          { id: "o4", text: "DELETE", correct: true },
        ],
      },
      {
        id: "q-css-box",
        type: "trueFalse",
        prompt:
          "With `box-sizing: border-box`, padding and border are included in the element's width.",
        explanation:
          "border-box includes padding and border within the declared width/height.",
        points: 1,
        options: [
          { id: "t", text: "True", correct: true },
          { id: "f", text: "False", correct: false },
        ],
      },
    ],
  },
];
