import { type KeyboardEvent, useRef } from "react";
import type { HomeComposerMode, HomeComposerTab } from "./homeComposerTabs";

// The stepped 1 · 2 · 3 tab bar above the home composer. A proper ARIA tablist with roving tabindex
// + arrow-key navigation (automatic activation — selection follows focus, the APG tabs pattern). The
// active tab uses kumo's designed brand/inverse pairing so the cyan reads AA in both themes; the
// numbered badge is graphical. The composer itself is the single shared tabpanel (panelId), whose
// draft swaps per tab — so switching tabs never loses what you typed elsewhere.
export default function HomeComposerTabBar({
  tabs,
  active,
  onSelect,
  panelId,
}: {
  tabs: readonly HomeComposerTab[];
  active: HomeComposerMode;
  onSelect: (id: HomeComposerMode) => void;
  panelId: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === active));

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (activeIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (activeIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = tabs.length - 1;
    }
    if (next < 0) return;
    event.preventDefault();
    onSelect(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="How to start"
      className="mx-auto inline-flex items-center gap-1 rounded-full border border-kumo-line bg-kumo-base p-1 shadow-sm"
    >
      {tabs.map((tab, index) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`home-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(tab.id)}
            onKeyDown={onKeyDown}
            className={`press group flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium tracking-[-0.2px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-kumo-brand ${
              selected
                ? "bg-kumo-brand text-kumo-inverse shadow-sm"
                : "text-kumo-subtle hover:bg-kumo-tint hover:text-kumo-default"
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
                selected ? "bg-kumo-inverse/20 text-kumo-inverse" : "bg-kumo-fill text-kumo-subtle"
              }`}
            >
              {tab.step}
            </span>
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
