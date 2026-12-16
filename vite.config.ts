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
  const crmUrl = env.VITE_SUPABASE_URL?.trim() || "";
  const useLocalCrmProxy =
    command === "serve" &&
    mode === "staging" &&
    env.VITE_USE_CRM_PACKAGES === "true" &&
    /^https:\/\//i.test(crmUrl);
  return {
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
          if (!file.startsWith(srcRoot) || !/\.(?:ts|tsx|js|jsx)$/.test(file)) return null;
          const refs = [
            "import.meta.env.VITE_SUPABASE_URL",
            "import.meta.env['VITE_SUPABASE_URL']",
            'import.meta.env["VITE_SUPABASE_URL"]',
          ];
          if (!refs.some(ref => source.includes(ref))) return null;
          let output = source;
          for (const ref of refs) output = output.replaceAll(ref, '(window.location.origin + "/__crm_proxy")');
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
