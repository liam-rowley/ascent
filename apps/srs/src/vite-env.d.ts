/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the Ascent hub (shell app) lives; defaults to the prod subdomain. */
  readonly VITE_HUB_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
