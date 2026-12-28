import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Worker de pdf.js copié dans public/ à chaque build (next.config.ts).
    "public/pdf.worker.min.mjs",
    // Scripts d'atelier de la chambre 3D, gardés tels quels.
    "scripts/palais-atelier/**",
  ]),
]);

export default eslintConfig;
