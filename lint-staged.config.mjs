import { defineConfig } from "lint-staged/config";

export default defineConfig({
  "*.{js,jsx,mjs,cjs}": ["eslint --fix", "prettier --write"],
  "*.{json,css,md,yml,yaml,html}": ["prettier --write"],
});
