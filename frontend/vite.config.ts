import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // loadEnv reads .env files AND process.env — both work.
  // The build pipeline injects VITE_BASE_PATH as a process.env var.
  const env = loadEnv(mode, process.cwd(), "");
  const base = env.VITE_BASE_PATH || "/";

  return {
    plugins: [react()],
    base,
  };
});
