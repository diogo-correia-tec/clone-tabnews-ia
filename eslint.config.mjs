import { defineConfig, globalIgnores } from "eslint/config";
import js from "@eslint/js";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier/flat";
import vitest from "@vitest/eslint-plugin";

const eslintConfig = defineConfig([
  js.configs.recommended,
  ...nextVitals,
  {
    files: ["tests/**/*.js"],
    ...vitest.configs.recommended,
  },
  {
    files: ["tests/**/*.js"],
    rules: {
      "vitest/no-restricted-vi-methods": [
        "error",
        {
          mock: "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          doMock:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          unmock:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          doUnmock:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          hoisted:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          fn: "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          spyOn:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          mocked:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          importMock:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          stubGlobal:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          stubEnv:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          unstubAllGlobals:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
          unstubAllEnvs:
            "Mocks são proibidos nos testes: acesse o servidor e o banco de verdade.",
        },
      ],
    },
  },
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
