import { pathKey } from "./workspace";

export interface RecentFile {
  path: string;
  name: string;
  openedAt: number;
}

export const RECENT_FILES_KEY = "leaf:recent-files";
export const MAX_RECENT_FILES = 20;

type RecentStorage = Pick<Storage, "getItem" | "setItem">;

function isRecentFile(value: unknown): value is RecentFile {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<RecentFile>;
  return typeof item.path === "string" && item.path.length > 0
    && typeof item.name === "string"
    && typeof item.openedAt === "number";
}

export function parseRecentFiles(raw: string | null): RecentFile[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isRecentFile).slice(0, MAX_RECENT_FILES) : [];
  } catch {
    return [];
  }
}

/** Convenience state only: storage failures must never block editing. */
export class RecentFiles {
  private entries: RecentFile[];

  constructor(private readonly storage: RecentStorage | null) {
    let raw: string | null = null;
    try { raw = storage?.getItem(RECENT_FILES_KEY) ?? null; } catch { /* Storage may be unavailable. */ }
    this.entries = parseRecentFiles(raw);
  }

  list(): readonly RecentFile[] {
    return this.entries;
  }

  record(path: string, name: string): void {
    if (!path || path.startsWith("browser:")) return;
    const key = pathKey(path);
    this.entries = [{ path, name, openedAt: Date.now() }, ...this.entries.filter((item) => pathKey(item.path) !== key)].slice(0, MAX_RECENT_FILES);
    this.flush();
  }

  remove(path: string): void {
    const key = pathKey(path);
    const next = this.entries.filter((item) => pathKey(item.path) !== key);
    if (next.length === this.entries.length) return;
    this.entries = next;
    this.flush();
  }

  clear(): void {
    if (!this.entries.length) return;
    this.entries = [];
    this.flush();
  }

  private flush(): void {
    try { this.storage?.setItem(RECENT_FILES_KEY, JSON.stringify(this.entries)); } catch { /* No preference storage required. */ }
  }
}
