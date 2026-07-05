import { useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@ascent/supabase";
import { parseQuizJson } from "@ascent/core";
import { Button } from "@ascent/ui";
import { useCreateQuiz } from "../lib/queries";
import { ErrorBanner } from "../components/form";

export function ImportPage() {
  const { user } = useAuth();
  const userId = user!.id;
  const navigate = useNavigate();
  const createQuiz = useCreateQuiz(userId);

  const [text, setText] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setText(await file.text());
      setErrors([]);
    }
  }

  async function handleImport() {
    setErrors([]);
    setSaveError(null);
    const parsed = parseQuizJson(text);
    if (!parsed.success) {
      setErrors(parsed.errors);
      return;
    }
    try {
      await createQuiz.mutateAsync({ quiz: parsed.data, isPublic });
      navigate("/", { replace: true });
    } catch (e) {
      setSaveError((e as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Import a quiz</h1>
        <p className="mt-1 text-sm text-slate-500">
          Upload or paste a quiz in the Ascent JSON format. It's validated
          before saving.
        </p>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          Upload a .json file
        </label>
        <input
          type="file"
          accept="application/json,.json"
          onChange={handleFile}
          className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100 dark:text-slate-300 dark:file:bg-brand-950 dark:file:text-brand-300"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="json"
          className="block text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          …or paste JSON
        </label>
        <textarea
          id="json"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={14}
          spellCheck={false}
          placeholder='{ "schemaVersion": "1", "title": "…", "settings": { "passThreshold": 70 }, "questions": [ … ] }'
          className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      {errors.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-red-700 dark:text-red-300">
            The quiz couldn't be validated:
          </p>
          <ul className="list-inside list-disc space-y-1 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {saveError && <ErrorBanner message={saveError} />}

      <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="size-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        Make this quiz public
      </label>

      <div className="flex gap-2">
        <Button
          onClick={handleImport}
          disabled={!text.trim() || createQuiz.isPending}
        >
          {createQuiz.isPending ? "Importing…" : "Import quiz"}
        </Button>
        <Button variant="ghost" onClick={() => navigate("/")}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
