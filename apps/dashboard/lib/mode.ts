export type BoardMode = "showcase" | "live";

export const MODE_STORAGE_KEY = "1o-board-mode";

export function readStoredMode(): BoardMode {
  if (typeof window === "undefined") return "showcase";
  const value = window.localStorage.getItem(MODE_STORAGE_KEY);
  return value === "live" ? "live" : "showcase";
}

export function storeMode(mode: BoardMode) {
  window.localStorage.setItem(MODE_STORAGE_KEY, mode);
}
