/// <reference types="vitest/config" />
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  base: command === "build" ? "/bolas-de-pelo/" : "/",
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
}));
