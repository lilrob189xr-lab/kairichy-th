import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // Isolation guard: the Command Center must never import website code.
      "no-restricted-imports": ["error", { patterns: [{ group: ["**/src/lib/*", "../../../src/*", "../../../../src/*"], message: "Do not import website code." }] }],
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
];
export default config;
