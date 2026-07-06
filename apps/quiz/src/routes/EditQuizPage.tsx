import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FormProvider,
  useFieldArray,
  useForm,
  useFormContext,
} from "react-hook-form";
import { useAuth } from "@ascent/supabase";
import { parseQuizJson, type Quiz } from "@ascent/core";
import { Button, Card, CardBody, Input, PageHeader, Spinner } from "@ascent/ui";
import {
  rowToQuiz,
  useCreateQuiz,
  useQuiz,
  useUpdateQuiz,
} from "../lib/queries";

type QType = "single" | "multi" | "trueFalse";

interface OptionForm {
  id: string;
  text: string;
  correct: boolean;
}
interface QuestionForm {
  id: string;
  type: QType;
  prompt: string;
  explanation: string;
  points: number;
  options: OptionForm[];
}
interface FormValues {
  title: string;
  description: string;
  isPublic: boolean;
  timeLimitMinutes: number | null;
  passThreshold: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  questions: QuestionForm[];
}

const uid = () => crypto.randomUUID();

function emptyOption(): OptionForm {
  return { id: uid(), text: "", correct: false };
}

function emptyQuestion(type: QType = "single"): QuestionForm {
  const base = { id: uid(), type, prompt: "", explanation: "", points: 1 };
  if (type === "trueFalse") {
    return {
      ...base,
      options: [
        { id: uid(), text: "True", correct: true },
        { id: uid(), text: "False", correct: false },
      ],
    };
  }
  return { ...base, options: [emptyOption(), emptyOption()] };
}

const EMPTY_FORM: FormValues = {
  title: "",
  description: "",
  isPublic: false,
  timeLimitMinutes: null,
  passThreshold: 70,
  shuffleQuestions: false,
  shuffleOptions: false,
  questions: [emptyQuestion("single")],
};

function quizToForm(quiz: Quiz, isPublic: boolean): FormValues {
  return {
    title: quiz.title,
    description: quiz.description ?? "",
    isPublic,
    timeLimitMinutes: quiz.settings.timeLimitSeconds
      ? Math.round(quiz.settings.timeLimitSeconds / 60)
      : null,
    passThreshold: quiz.settings.passThreshold,
    shuffleQuestions: quiz.settings.shuffleQuestions,
    shuffleOptions: quiz.settings.shuffleOptions,
    questions: quiz.questions.map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      explanation: q.explanation ?? "",
      points: q.points,
      options: q.options.map((o) => ({
        id: o.id,
        text: o.text,
        correct: o.correct,
      })),
    })),
  };
}

function formToQuiz(values: FormValues): Quiz | string[] {
  const raw = {
    schemaVersion: "1",
    title: values.title,
    description: values.description.trim() || undefined,
    settings: {
      timeLimitSeconds:
        values.timeLimitMinutes && Number.isFinite(values.timeLimitMinutes)
          ? Math.round(values.timeLimitMinutes * 60)
          : undefined,
      passThreshold: Number(values.passThreshold),
      shuffleQuestions: values.shuffleQuestions,
      shuffleOptions: values.shuffleOptions,
    },
    questions: values.questions.map((q) => ({
      id: q.id,
      type: q.type,
      prompt: q.prompt,
      explanation: q.explanation.trim() || undefined,
      points: Number(q.points),
      options: q.options.map((o) => ({
        id: o.id,
        text: o.text,
        correct: o.correct,
      })),
    })),
  };
  const parsed = parseQuizJson(raw);
  return parsed.success ? parsed.data : parsed.errors;
}

export function EditQuizPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const { user } = useAuth();
  const userId = user!.id;
  const navigate = useNavigate();

  const existing = useQuiz(id);
  const createQuiz = useCreateQuiz(userId);
  const updateQuiz = useUpdateQuiz(userId);

  const form = useForm<FormValues>({ defaultValues: EMPTY_FORM });
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  // Move focus to the error summary when a save fails validation.
  useEffect(() => {
    if (formErrors.length > 0 || saveError) errorRef.current?.focus();
  }, [formErrors, saveError]);

  useEffect(() => {
    if (isEdit && existing.data) {
      const quiz = rowToQuiz(existing.data);
      if (quiz) form.reset(quizToForm(quiz, existing.data.is_public));
    }
  }, [isEdit, existing.data, form]);

  const questions = useFieldArray({
    control: form.control,
    name: "questions",
  });

  async function onSubmit(values: FormValues) {
    setFormErrors([]);
    setSaveError(null);
    const result = formToQuiz(values);
    if (Array.isArray(result)) {
      setFormErrors(result);
      return;
    }
    try {
      if (isEdit && id) {
        await updateQuiz.mutateAsync({ id, quiz: result, isPublic: values.isPublic });
      } else {
        await createQuiz.mutateAsync({ quiz: result, isPublic: values.isPublic });
      }
      navigate("/", { replace: true });
    } catch (e) {
      setSaveError((e as Error).message);
    }
  }

  if (isEdit && existing.isLoading) {
    return (
      <div className="grid place-items-center py-16">
        <Spinner className="size-7" />
      </div>
    );
  }

  const saving = createQuiz.isPending || updateQuiz.isPending;

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <PageHeader
          title={isEdit ? "Edit quiz" : "Create quiz"}
          actions={
            <>
              <Button
                variant="ghost"
                type="button"
                onClick={() => navigate("/")}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save quiz"}
              </Button>
            </>
          }
        />

        <QuizSettingsFields />

        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">
              Questions ({questions.fields.length})
            </h2>
          </div>

          {questions.fields.map((field, index) => (
            <QuestionCard
              key={field.id}
              index={index}
              onRemove={() =>
                questions.fields.length > 1 && questions.remove(index)
              }
            />
          ))}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => questions.append(emptyQuestion("single"))}
            >
              + Add question
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => questions.append(emptyQuestion("trueFalse"))}
            >
              + True / False
            </Button>
          </div>
        </div>

        {(formErrors.length > 0 || saveError) && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 outline-none dark:border-red-900 dark:bg-red-950 dark:text-red-300"
          >
            {saveError && <p>{saveError}</p>}
            {formErrors.length > 0 && (
              <ul className="list-inside list-disc space-y-1">
                {formErrors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>
    </FormProvider>
  );
}

function QuizSettingsFields() {
  const { register } = useFormContext<FormValues>();
  return (
    <Card>
      <CardBody className="grid gap-5 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="mb-1 block text-sm font-medium">Title</span>
          <Input placeholder="e.g. AWS Practice Exam" {...register("title")} />
        </label>
        <label className="sm:col-span-2">
          <span className="mb-1 block text-sm font-medium">
            Description (optional)
          </span>
          <Input {...register("description")} />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium">
            Pass threshold (%)
          </span>
          <Input
            type="number"
            min={0}
            max={100}
            {...register("passThreshold", { valueAsNumber: true })}
          />
        </label>
        <label>
          <span className="mb-1 block text-sm font-medium">
            Time limit (minutes, blank = untimed)
          </span>
          <Input
            type="number"
            min={1}
            {...register("timeLimitMinutes", {
              setValueAs: (v) =>
                v === "" || v === null || v === undefined ? null : Number(v),
            })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...register("shuffleQuestions")} />
          Shuffle questions
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" {...register("shuffleOptions")} />
          Shuffle options
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" className="size-4" {...register("isPublic")} />
          Make this quiz public
        </label>
      </CardBody>
    </Card>
  );
}

function QuestionCard({
  index,
  onRemove,
}: {
  index: number;
  onRemove: () => void;
}) {
  const { register, control, watch, setValue, getValues } =
    useFormContext<FormValues>();
  const options = useFieldArray({
    control,
    name: `questions.${index}.options`,
  });
  const type = watch(`questions.${index}.type`);
  const multi = type === "multi";

  function selectSingleCorrect(optionIndex: number) {
    const opts = getValues(`questions.${index}.options`);
    opts.forEach((_, i) => {
      setValue(`questions.${index}.options.${i}.correct`, i === optionIndex);
    });
  }

  function changeType(next: QType) {
    setValue(`questions.${index}.type`, next);
    if (next === "trueFalse") {
      options.replace([
        { id: uid(), text: "True", correct: true },
        { id: uid(), text: "False", correct: false },
      ]);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <span className="mt-2 text-sm font-semibold text-slate-500">
            Q{index + 1}
          </span>
          <div className="flex flex-1 flex-col gap-3">
            <Input
              placeholder="Question prompt"
              {...register(`questions.${index}.prompt`)}
            />
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={type}
                onChange={(e) => changeType(e.target.value as QType)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm dark:border-slate-600 dark:bg-slate-900"
              >
                <option value="single">Single choice</option>
                <option value="multi">Multiple answers</option>
                <option value="trueFalse">True / False</option>
              </select>
              <label className="flex items-center gap-2 text-sm">
                Points
                <Input
                  type="number"
                  min={1}
                  className="w-20"
                  {...register(`questions.${index}.points`, {
                    valueAsNumber: true,
                  })}
                />
              </label>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-red-600"
            onClick={onRemove}
          >
            Remove
          </Button>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Options ({multi ? "check all correct" : "select the correct one"})
          </p>
          {options.fields.map((field, oi) => (
            <div key={field.id} className="flex items-center gap-2">
              <input
                type={multi ? "checkbox" : "radio"}
                name={`correct-${index}`}
                className="size-4"
                checked={watch(`questions.${index}.options.${oi}.correct`)}
                onChange={(e) => {
                  if (multi) {
                    setValue(
                      `questions.${index}.options.${oi}.correct`,
                      e.target.checked,
                    );
                  } else {
                    selectSingleCorrect(oi);
                  }
                }}
              />
              <Input
                placeholder={`Option ${oi + 1}`}
                readOnly={type === "trueFalse"}
                {...register(`questions.${index}.options.${oi}.text`)}
              />
              {type !== "trueFalse" && options.fields.length > 2 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => options.remove(oi)}
                >
                  ✕
                </Button>
              )}
            </div>
          ))}
          {type !== "trueFalse" && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => options.append(emptyOption())}
            >
              + Add option
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
