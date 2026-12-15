import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Adds a Content-Security-Policy <meta> to the production build. GitHub Pages cannot send
 * response headers, so this is the only way to set one there. Inline scripts left in the
 * built page are allowed by their SHA-256 hash, so editing one updates the policy itself.
 * Dev builds are left alone, because Vite's dev server injects inline styles and a websocket.
 */
function contentSecurityPolicy() {
  return {
    name: "content-security-policy",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
          .map(([, body]) => `'sha256-${createHash("sha256").update(body.replace(/\r\n/g, "\n")).digest("base64")}'`)
          .join(" ");
        const policy = [
          "default-src 'self'",
          `script-src 'self'${hashes ? ` ${hashes}` : ""}`,
          "style-src 'self'",
          "img-src 'self' data:",
          "font-src 'self' data:",
          "connect-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'none'",
        ].join("; ");
        return html.replace(
          /<meta charset="UTF-8" \/>/,
          (charset) =>
            `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`
        );
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), contentSecurityPolicy()],
  // Uses /markdown-flow/ in GitHub Pages CI (via VITE_BASE_PATH) and ./ locally
  base: process.env.VITE_BASE_PATH || "./",
});
