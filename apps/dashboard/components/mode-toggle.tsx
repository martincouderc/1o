"use client";

import type { BoardMode } from "@/lib/mode";

export function ModeToggle({
  mode,
  onChange,
}: {
  mode: BoardMode;
  onChange: (mode: BoardMode) => void;
}) {
  return (
    <div className="inline-flex gap-1 rounded-sm border border-line bg-sheet p-0.5 text-sm">
      <button
        type="button"
        onClick={() => onChange("showcase")}
        className={
          mode === "showcase"
            ? "rounded-sm bg-marker px-3 py-1 text-sheet"
            : "rounded-sm px-3 py-1 text-muted hover:text-ink"
        }
      >
        Showcase demo
      </button>
      <button
        type="button"
        onClick={() => onChange("live")}
        className={
          mode === "live"
            ? "rounded-sm bg-marker px-3 py-1 text-sheet"
            : "rounded-sm px-3 py-1 text-muted hover:text-ink"
        }
      >
        Live only
      </button>
    </div>
  );
}
