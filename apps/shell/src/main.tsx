import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { initSupabase, AuthProvider } from "@ascent/supabase";
import App from "./App";
import "./index.css";

initSupabase({
  url: import.meta.env.VITE_SUPABASE_URL,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
