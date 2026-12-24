import { describe, expect, it } from "vitest";
import { orderSuggestionsByMode } from "./HomeTaskSuggestions";
import type { HomeComposerMode } from "./homeComposerTabs";

const fixture: Array<{ id: string; kind: HomeComposerMode }> = [
  { id: "research", kind: "ask" },
  { id: "insights", kind: "ask" },
  { id: "doc", kind: "create" },
  { id: "deck", kind: "create" },
  { id: "flow", kind: "build" },
  { id: "app", kind: "build" },
];

describe("orderSuggestionsByMode", () => {
  it("leads with the active tab's own intent", () => {
    const out = orderSuggestionsByMode("build", fixture, 3);
    expect(out.slice(0, 2).map((s) => s.kind)).toEqual(["build", "build"]);
  });

  it("fills the remainder from other intents so the list is always `count` long", () => {
    const out = orderSuggestionsByMode("ask", fixture, 3);
    expect(out).toHaveLength(3);
    expect(out[0].kind).toBe("ask");
    expect(out[1].kind).toBe("ask");
    // third is a filler from another intent
    expect(out[2].kind).not.toBe("ask");
  });

  it("never duplicates a suggestion", () => {
    const out = orderSuggestionsByMode("create", fixture, 6);
    expect(new Set(out.map((s) => s.id)).size).toBe(out.length);
  });

  it("returns the natural head when no mode is given", () => {
    const out = orderSuggestionsByMode(undefined, fixture, 3);
    expect(out.map((s) => s.id)).toEqual(["research", "insights", "doc"]);
  });

  it("never returns more than the list holds", () => {
    const out = orderSuggestionsByMode("ask", fixture.slice(0, 2), 3);
    expect(out).toHaveLength(2);
  });
});
