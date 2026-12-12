import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "b09c21020adfad615ab38140968be1f5",
  worker: defineWorker({
    name: "1o-dashboard",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-12",
    workersDev: true,
    observability: {
      enabled: true,
      traces: { enabled: true },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      SUPABASE_URL: bindings.secret(),
      SUPABASE_SECRET_KEY: bindings.secret(),
    },
  }),
});
