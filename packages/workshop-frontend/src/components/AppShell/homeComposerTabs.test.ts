import { describe, expect, it } from "vitest";
import {
  DEFAULT_HOME_COMPOSER_TAB,
  HOME_COMPOSER_TABS,
  draftScopeForTab,
  type HomeComposerMode,
} from "./homeComposerTabs";

describe("HOME_COMPOSER_TABS", () => {
  it("defines exactly three stepped tabs numbered 1 · 2 · 3", () => {
    expect(HOME_COMPOSER_TABS).toHaveLength(3);
    expect(HOME_COMPOSER_TABS.map((t) => t.step)).toEqual([1, 2, 3]);
  });

  it("covers the three hero intents in order", () => {
    expect(HOME_COMPOSER_TABS.map((t) => t.id)).toEqual(["ask", "create", "build"]);
  });

  it("gives every tab a non-empty label, subtitle, and tailored placeholder", () => {
    for (const tab of HOME_COMPOSER_TABS) {
      expect(tab.label.length).toBeGreaterThan(0);
      expect(tab.subtitle.length).toBeGreaterThan(0);
      expect(tab.placeholder.length).toBeGreaterThan(0);
    }
  });

  it("gives each tab a DISTINCT placeholder so the intent reads differently per tab", () => {
    const placeholders = HOME_COMPOSER_TABS.map((t) => t.placeholder);
    expect(new Set(placeholders).size).toBe(placeholders.length);
  });

  it("defaults to the ask tab", () => {
    expect(DEFAULT_HOME_COMPOSER_TAB).toBe("ask");
    expect(HOME_COMPOSER_TABS.some((t) => t.id === DEFAULT_HOME_COMPOSER_TAB)).toBe(true);
  });
});

describe("draftScopeForTab", () => {
  it("derives a stable, per-tab scope so each tab persists its own draft", () => {
    expect(draftScopeForTab("ask")).toBe("home-ask");
    expect(draftScopeForTab("create")).toBe("home-create");
    expect(draftScopeForTab("build")).toBe("home-build");
  });

  it("produces a UNIQUE scope per tab (no two tabs share a draft key)", () => {
    const scopes = (["ask", "create", "build"] as HomeComposerMode[]).map(draftScopeForTab);
    expect(new Set(scopes).size).toBe(scopes.length);
  });
});
