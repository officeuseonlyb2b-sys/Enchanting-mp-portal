import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { galleryWatcherPlugin } from "./vite-gallery-plugin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
/**
 * Local CRM catalogue proxy. Staging browser origins (e.g. localhost:5174)
 * may not appear in Traefik's CORS allowlist. Proxy only in local Vite dev,
 * never in a built/deployed portal. Credentials remain browser-safe anon keys.
 */
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const crmUrl = env.VITE_SUPABASE_URL?.trim() || "";
  const useLocalCrmProxy =
    command === "serve" &&
    mode === "staging" &&
    env.VITE_USE_CRM_PACKAGES === "true" &&
    /^https:\/\//i.test(crmUrl);

  return {
    plugins: [react(), tailwindcss(), viteSingleFile(), galleryWatcherPlugin()],
    ...(useLocalCrmProxy ? {
      server: {
        proxy: {
          "/__crm_proxy": {
            target: new URL(crmUrl).origin,
            changeOrigin: true,
            secure: true,
            rewrite: (url: string) => url.replace(/^\/__crm_proxy(?=\/|$)/, ""),
          },
        },
      },
    } : {}),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
  };
});
