import {
  OBSERVABILITY, bindings, defineGadgetsWorker, type WranglerExtras,
} from "@gadgets/scripts/worker-config";

export default defineGadgetsWorker({
  name: "router",
  entrypoint: "src/index.ts",

  // Route HTML navigation through the auth gate and serve bundled assets directly.
  assets: {
    notFoundHandling: "single-page-application",
    runWorkerFirst: ["/*", "!/assets/*"],
  },

  env: {
    // Gatekeeper service bindings (GATEKEEPER_*) are added dynamically at deploy time — by the
    // deploy service for customer instances, from the release manifest's binding templates. Only
    // the static backend binding is checked in.
    WORKSHOP_BACKEND: bindings.worker({ worker: "workshop-backend" }),
    ASSETS: bindings.assets(),
    CF_VERSION: bindings.versionMetadata(),
  },

  observability: OBSERVABILITY,
});

export const wrangler = {
  assetsDirectory: "../workshop-frontend/dist",
  flagship: [{ binding: "FLAGS", app_id: "83ba3cf1-c6ae-4858-9a22-380fd0589661" }],
} satisfies WranglerExtras;
