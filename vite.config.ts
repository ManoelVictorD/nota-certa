import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Porta fixa do Tauri (devUrl em src-tauri/tauri.conf.json).
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      include: ["src/lib/**/*.ts"],
      exclude: ["src/lib/types.ts"],
      thresholds: { lines: 70, statements: 70, functions: 65, branches: 69 } // ratchet H2 19/12: branches 69,92 medido (tests/api.test.ts; meta 70),
    },
  },
});
