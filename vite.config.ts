import { homedir } from "node:os";
import { existsSync, readFileSync } from "node:fs";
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
/** Only in local Vite staging dev: same-origin relay avoids changing Traefik CORS per localhost port. */
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const defaults = command === "serve" && mode === "development" && !env.VITE_SUPABASE_URL && !env.VITE_SUPABASE_PUBLISHABLE_KEY && !env.VITE_USE_CRM_PACKAGES;
  if (defaults) {
    const file = path.join(homedir(), "EMP-Portal-Public.json");
    if (!existsSync(file)) throw new Error("One-time setup: copy EMP-Portal-Public.json to your home folder. Never commit it.");
    const config = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    const key = String(config.publishableKey || "");
    if (!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key) &&
        !(key.split(".").length === 3 && JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role === "anon"))
      throw new Error("Expected a public browser key");
    env.VITE_SUPABASE_URL = "https://crm-api.enchantingmp.com";
    env.VITE_USE_CRM_PACKAGES = "true";
    env.VITE_SUPABASE_PUBLISHABLE_KEY = key;
  }
  const crmUrl = env.VITE_SUPABASE_URL?.trim() || "";
  const useLocalCrmProxy =
    command === "serve" &&
    (mode === "staging" || mode === "development") &&
    env.VITE_USE_CRM_PACKAGES === "true" &&
    /^https:\/\//i.test(crmUrl);
  return {
    define: defaults ? {
      "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(env.VITE_SUPABASE_PUBLISHABLE_KEY),
      "import.meta.env.VITE_USE_CRM_PACKAGES": JSON.stringify("true"),
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(crmUrl),
    } : {},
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
  plugins: [react(), tailwindcss(), viteSingleFile(), galleryWatcherPlugin(),
      // Local/staging only: route any direct Supabase URL reference in Portal
      // source through the same-origin Vite proxy. Some agent auth components
      // create their own client instead of using getSupabaseClient().
    ...(useLocalCrmProxy ? [{
        name: "emp-local-auth-origin-proxy",
        enforce: "pre" as const,
        transform(source: string, id: string) {
          const file = id.replace(/\\/g, "/").split("?")[0];
          const srcRoot = path.resolve(__dirname, "src").replace(/\\/g, "/") + "/";
          if (file.endsWith("/mediaResolver.ts") || !file.startsWith(srcRoot) || !/\.(?:ts|tsx|js|jsx)$/.test(file)) return null;
          const refs = [
            "import.meta.env.VITE_SUPABASE_URL",
            "import.meta.env['VITE_SUPABASE_URL']",
            'import.meta.env["VITE_SUPABASE_URL"]',
          ];
          if (!refs.some(ref => source.includes(ref))) return null;
          let output = source;
          for (const ref of refs) output = output.split(ref).join( '(window.location.origin + "/__crm_proxy")');
          return { code: output, map: null };
        },
      }] : []),
    ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  };
});
