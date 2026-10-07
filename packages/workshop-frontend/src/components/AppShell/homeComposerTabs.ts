// The home composer is split into three stepped tabs — Ask · Create · Build — each a distinct way
// to start work, mirroring the hero copy ("Ask a question, create an output, or create an app that
// works with your tools and data"). Each tab keeps its OWN draft: the composer persists per-tab via
// a tab-scoped draftStorageKey (see composerDraftStorageKey + ChatInput's key-change restore), so
// switching tabs never loses what you typed in another. Kept pure + data-only so the config and the
// scope derivation are unit-tested without rendering the composer.

export type HomeComposerMode = "ask" | "create" | "build";

export interface HomeComposerTab {
  /** Stable id; also the task-suggestion `kind` and the draft-scope suffix. */
  id: HomeComposerMode;
  /** 1 · 2 · 3 — shown as the stepped index in the tab chip. */
  step: 1 | 2 | 3;
  /** Short tab label. */
  label: string;
  /** One-line intent shown under the hero when this tab is active. */
  subtitle: string;
  /** Composer placeholder tailored to the intent. */
  placeholder: string;
}

export const HOME_COMPOSER_TABS: readonly HomeComposerTab[] = [
  {
    id: "ask",
    step: 1,
    label: "Ask",
    subtitle: "Ask a question and get a clear, sourced answer — research, analysis, or a quick fact.",
    placeholder: "Ask anything — a question, a fact, or a quick analysis of something you share…",
  },
  {
    id: "create",
    step: 2,
    label: "Create",
    subtitle: "Create an output — a document, deck, spreadsheet, or image, drafted and ready to edit.",
    placeholder: "Describe the output to create — a doc, deck, sheet, or image…",
  },
  {
    id: "build",
    step: 3,
    label: "Build",
    subtitle: "Build an app or automation that works with your tools and data, and runs on its own.",
    placeholder: "Describe the app or automation to build — connected to your tools and data…",
  },
] as const;

/** Session-storage scope for a tab's draft (combined with the user id by composerDraftStorageKey). */
export function draftScopeForTab(id: HomeComposerMode): string {
  return `home-${id}`;
}

/** The default tab on a cold load — the lowest-friction intent. */
export const DEFAULT_HOME_COMPOSER_TAB: HomeComposerMode = "ask";
