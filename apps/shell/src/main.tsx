import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initSupabase, AuthProvider } from "@ascent/supabase";
import App from "./App";
import "./index.css";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (supabaseUrl && supabaseAnonKey) {
  initSupabase({ url: supabaseUrl, anonKey: supabaseAnonKey });
} else {
  console.warn(
    "VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set — the signed-in state is disabled for this build.",
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
