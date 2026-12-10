import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Uses /markdown-flow/ in GitHub Pages CI (via VITE_BASE_PATH) and ./ locally
  base: process.env.VITE_BASE_PATH || "./",
});
