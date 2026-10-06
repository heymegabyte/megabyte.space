/**
 * Models data model + the live DEPTH helper. The /models route is otherwise a thin view over the
 * SAMPLE `SUGGESTED_MODELS` catalog (flattened + filtered inline in routes/models.tsx). This file owns
 * the ONE piece of derived logic worth proving in isolation: `summarizeModels`, which turns the REAL
 * model-access RPCs (listModels + getPreferredModel) into the live "your model access" band that LEADS
 * the page — how many models this workspace can actually run + the current default.
 *
 * DEPTH (the fires 187/188/190/202/203/206 template): a pure summarize* helper (fail-soft states) + a
 * fail-soft useEffect fetch + augment-not-replace (the sample catalog stays rich below) + an honest
 * hybrid chip ("Live · your model access · sample catalog below"). Pure → unit-proven in models.test.ts
 * (per the "pure-logic unit test beats mutable-account verify" lesson — the live surface is covered by
 * verify-models-catalog's liveBand assertion).
 */

export type ModelAccessSummary = {
  headline: string
  sub: string
  state: 'loading' | 'unavailable' | 'empty' | 'active'
}

/**
 * Summarize the REAL model access (from AuthenticatedApi.listModels + getPreferredModel) into the live
 * band above the sample catalog. Fail-soft, in priority order:
 *  - not loaded yet            → loading
 *  - the fetch threw (errored) → unavailable (distinct from a genuine empty — honesty: never claim
 *                                "0 enabled" when the RPC actually failed)
 *  - loaded, zero available    → empty (no provider enabled)
 *  - loaded, ≥1 available      → active ("N models available" + the current default)
 * `availableCount` is the REAL count this workspace can run (listModels().length); `preferredModel` is
 * the current default id (or null). Pure — the DEPTH band runs entirely through this (same shape as
 * /presence's summarizePresence + /ai-gateway's deriveGatewayStatus).
 */
export function summarizeModels(
  availableCount: number,
  preferredModel: string | null,
  loaded: boolean,
  errored: boolean,
): ModelAccessSummary {
  if (!loaded)
    return { headline: 'Checking access…', sub: 'Reading the models your workspace can run', state: 'loading' }
  if (errored)
    return { headline: 'Access unavailable', sub: "Couldn't read your model access right now", state: 'unavailable' }
  if (availableCount <= 0)
    return { headline: 'No models enabled', sub: 'Enable a provider to start running models', state: 'empty' }
  const noun = availableCount === 1 ? 'model' : 'models'
  const sub = preferredModel ? `Default · ${preferredModel}` : 'No default set yet'
  return { headline: `${availableCount} ${noun} available`, sub, state: 'active' }
}
