import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// Static SPA. nginx serves build/ on metaracing.in and proxies /api/ to the
// EdgeSync Django backend, so the browser only ever talks to its own origin.
// In dev, /api is forwarded to DEV_API_TARGET (see .env).
const projectRoot = import.meta.dirname;

export default defineConfig(({ mode }) => {
  // Read every key (not just VITE_*) from metaracing/.env*; these stay in Node.
  const env = loadEnv(mode, projectRoot, "");
  const apiTarget = env.DEV_API_TARGET || "http://127.0.0.1:8000";

  return {
    plugins: [react()],
    envDir: projectRoot, // root is client/, but the .env files live here
    resolve: {
      alias: {
        "@": path.resolve(projectRoot, "client", "src"),
        "@assets": path.resolve(projectRoot, "attached_assets"),
      },
    },
    root: path.resolve(projectRoot, "client"),
    build: {
      outDir: path.resolve(projectRoot, "build"),
      emptyOutDir: true,
    },
    server: {
      port: Number(env.DEV_PORT) || 5173,
      proxy: {
        "/api": {
          target: apiTarget,
          // nginx picks the server block by Host, so it must be metaracing.in
          changeOrigin: true,
          secure: true,
        },
      },
      fs: {
        strict: true,
        deny: ["**/.*"],
      },
    },
  };
});
