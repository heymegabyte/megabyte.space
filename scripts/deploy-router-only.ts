// Manual incident release. Keep imports inert and use the full release's build configuration.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { deployIncidentWorker } from "./deploy.ts";

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await deployIncidentWorker("router");
}
