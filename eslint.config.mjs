// npm run lint. Next's recommended rules (React, hooks, Next-specific, TypeScript).
// Kept out of the Netlify build on purpose (next.config.mjs: eslint.ignoreDuringBuilds).
//
// Errors are for things that are bugs; style findings in code that predates the linter are
// warnings, so `npm run lint` passes today and gets stricter as they're cleaned up.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: [".next/**", "node_modules/**", ".netlify/**", "public/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Pages Router rule. Here the plain <a> links are deliberate full-page loads: API downloads,
      // the static visualiser app, and billing after a plan change.
      "@next/next/no-html-link-for-pages": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }],
      "prefer-const": "warn",
    },
  },
  // Netlify's scheduled/background functions are written the way Netlify documents them: an unnamed default export.
  { files: ["netlify/functions/**"], rules: { "import/no-anonymous-default-export": "off" } },
  // Test scripts poke at parsed JSON (structured data, API bodies); `any` is fine there.
  { files: ["scripts/**"], rules: { "@typescript-eslint/no-explicit-any": "off", "@typescript-eslint/no-unused-expressions": "off" } },
];

export default config;
