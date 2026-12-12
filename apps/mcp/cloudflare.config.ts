import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker.ts" with { type: "cf-worker" };

export default defineConfig({
  accountId: "b09c21020adfad615ab38140968be1f5",
  worker: {
    name: "1o-mcp",
    compatibilityDate: "2026-12-12",
    entrypoint,
    workersDev: true,
    observability: {
      enabled: true,
      traces: { enabled: true },
    },
    env: {
      SUPABASE_URL: bindings.secret(),
      SUPABASE_SECRET_KEY: bindings.secret(),
    },
  },
});
