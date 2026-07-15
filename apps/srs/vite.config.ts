import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  // Subdomain deploys serve from "/"; path-based hosts (e.g. GitHub Pages)
  // set BASE_PATH per app — see .github/workflows/deploy-pages.yml.
  base: process.env.BASE_PATH || "/",
  plugins: [
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
  server: { port: 5175, allowedHosts: [".ascent.localhost"] },
});
