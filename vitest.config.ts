import path from "node:path";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: {
    environment: "node",
    include: ["**/__tests__/**/*.test.ts", "**/*.test.ts"],
    // Agent worktrees live in .claude/worktrees inside the main checkout; never run their files.
    exclude: [...configDefaults.exclude, "**/.next/**", "**/.claude/**"],
  },
});
