type UiFeatureFlagDefinition = {
  key: string;
  dev: boolean;
  default: boolean;
};

/** UI feature flags resolved by `workshop-backend` for `workshop-frontend`. */
export const UI_FEATURE_FLAGS = [
  // The AI model catalog route (/models). dev:true = visible in local dev; default:false = dark on
  // prod until promoted via Flagship/admin. First real feature flag (projectsites-absorption slice).
  { key: "model-catalog", dev: true, default: true },
  // The Gadgets table route (/gadgets). A benign read-only Notion-style listing of the user's
  // workspaces (reuses the DataTable primitive). Two-way door, so the flag is a killswitch — same
  // rationale as model-catalog. dev:true = visible locally; default:true = on (nothing destructive).
  { key: "gadgets-table", dev: true, default: true },
  // The Pulse route (/pulse) — the Opportunity Engine, first slice (North Star WS-N1). Proactively
  // surfaces REAL computed opportunities (models to unlock, first gadget to build, integrations)
  // from existing RPCs — frontend-only, read-only, every opportunity is TRUE or not shown. Benign,
  // so the flag is a killswitch. dev:true = visible locally; default:true = on (nothing destructive).
  { key: "pulse", dev: true, default: true },
] as const satisfies readonly UiFeatureFlagDefinition[];

type UiFeatureFlag = (typeof UI_FEATURE_FLAGS)[number];

/** Valid keys accepted by `useUiFeatureFlag()`. */
export type UiFeatureFlagName = UiFeatureFlag["key"];

/** Resolved boolean values for every registered UI feature flag. */
export type UiFeatureFlags = Record<UiFeatureFlagName, boolean>;

/** Flag values used by local Workshop development. */
export const DEV_UI_FEATURE_FLAGS = Object.fromEntries(
  UI_FEATURE_FLAGS.map((flag) => [flag.key, flag.dev] as const),
) as UiFeatureFlags;

/** Flag values used when Flagship is unavailable or unconfigured. */
export const DEFAULT_UI_FEATURE_FLAGS = Object.fromEntries(
  UI_FEATURE_FLAGS.map((flag) => [flag.key, flag.default] as const),
) as UiFeatureFlags;
