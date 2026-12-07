/// <reference types="vitest/config" />
import { defineConfig } from "vite";

function lerEnvOpcional(chave: string): string | undefined {
  const globalComProcess = globalThis as {
    readonly process?: { readonly env?: Readonly<Record<string, string | undefined>> };
  };
  return globalComProcess.process?.env?.[chave];
}

export default defineConfig(({ command, mode }) => {
  const ehDesktop =
    mode === "desktop" || Boolean(lerEnvOpcional("TAURI_ENV_PLATFORM"));
  const base = command === "build" && !ehDesktop ? "/bolas-de-pelo/" : "/";

  return {
    base,
    clearScreen: false,
    server: {
      port: 5173,
      strictPort: true,
    },
    test: {
      include: ["tests/**/*.test.ts"],
      environment: "node",
    },
  };
});
