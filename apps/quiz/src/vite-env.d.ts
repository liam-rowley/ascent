/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Unset builds still render, but auth and quiz data are disabled. */
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Where the Ascent hub (shell app) lives; defaults to the prod subdomain. */
  readonly VITE_HUB_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
