import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

export type AscentSupabaseClient = ReturnType<
  typeof createBrowserClient<Database>
>;

let client: AscentSupabaseClient | null = null;

export interface InitSupabaseConfig {
  url: string;
  anonKey: string;
  /** Override the cookie domain used to share the session across subdomains. */
  cookieDomain?: string;
}

/**
 * Create the singleton browser client. Call once during app startup. Sessions
 * are stored in cookies scoped (by default) to the registrable parent domain so
 * they carry across the Ascent subdomains.
 */
export function initSupabase(config: InitSupabaseConfig): AscentSupabaseClient {
  const domain = config.cookieDomain ?? defaultCookieDomain();
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:";

  client = createBrowserClient<Database>(config.url, config.anonKey, {
    cookieOptions: {
      domain,
      path: "/",
      sameSite: "lax",
      secure,
    },
  });
  return client;
}

/**
 * Whether initSupabase() has run. Lets UI degrade gracefully (e.g. render
 * signed-out) when a build ships without Supabase credentials.
 */
export function isSupabaseInitialized(): boolean {
  return client !== null;
}

export function getSupabase(): AscentSupabaseClient {
  if (!client) {
    throw new Error(
      "Supabase client not initialized — call initSupabase() during app startup.",
    );
  }
  return client;
}

/** Share the auth session across *.ascent.app / *.ascent.localhost subdomains. */
function defaultCookieDomain(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const host = window.location.hostname;
  if (host === "ascent.app" || host.endsWith(".ascent.app")) {
    return ".ascent.app";
  }
  if (host === "ascent.localhost" || host.endsWith(".ascent.localhost")) {
    return ".ascent.localhost";
  }
  return undefined; // plain localhost / 127.0.0.1 / preview hosts -> host-only cookie
}
