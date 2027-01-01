import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

// eslint-config-next 15 ships legacy (eslintrc) configs, not flat arrays, so
// they must be loaded through FlatCompat.
const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "web/.next/**",
      // CommonJS config files.
      "jest.config.js",
      "next-env.d.ts",
      // Cloud Functions have their own tsconfig/toolchain.
      "functions/**",
    ],
  },
  {
    rules: {
      // Loading data and setting state inside an effect is an intentional,
      // standard pattern here, so treat this as a warning.
      "react-hooks/exhaustive-deps": "warn",
    },
  },
];

export default eslintConfig;
