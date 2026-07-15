/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Unset builds still render, but the signed-in state is disabled. */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Sub-app locations; default to the prod subdomains. */
  readonly VITE_QUIZ_URL?: string;
  readonly VITE_SRS_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
