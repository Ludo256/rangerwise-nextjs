import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: { "server-only": fileURLToPath(new URL("./tests/server-only.ts", import.meta.url)) },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["tests/**/*.unit.{test,spec}.?(c|m)[jt]s?(x)"],
          exclude: ["**/node_modules/**", "**/.next/**"],
          setupFiles: ["./tests/vitest.setup.ts"],
        },
      },
    ],
  },
});
