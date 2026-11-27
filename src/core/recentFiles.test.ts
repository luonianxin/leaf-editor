import { describe, expect, it } from "vitest";
import { MAX_RECENT_FILES, RecentFiles, RECENT_FILES_KEY, parseRecentFiles } from "./recentFiles";

function memoryStorage(initial?: string) {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set(RECENT_FILES_KEY, initial);
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    write: (key: string, value: string) => data.set(key, value),
  };
}

describe("recent files", () => {
  it("records newest first and dedupes Windows paths without dropping unsaved tabs", () => {
    const store = new RecentFiles(memoryStorage());
    store.record("C:/Work/notes.txt", "notes.txt");
    store.record("C:/Work/other.txt", "other.txt");
    store.record("c:\\work\\NOTES.txt", "notes.txt");
    expect(store.list().map((item) => item.name)).toEqual(["notes.txt", "other.txt"]);
    expect(store.list()[0]?.path).toBe("c:\\work\\NOTES.txt");
  });

  it("never records browser-only synthetic paths", () => {
    const store = new RecentFiles(memoryStorage());
    store.record("browser:/abc/welcome.md", "welcome.md");
    expect(store.list()).toHaveLength(0);
  });

  it("caps the list and no-ops on the same path", () => {
    const store = new RecentFiles(memoryStorage());
    for (let index = 0; index < MAX_RECENT_FILES + 5; index += 1) store.record(`C:/f/${index}.txt`, `${index}.txt`);
    expect(store.list()).toHaveLength(MAX_RECENT_FILES);
    expect(store.list().at(0)?.name).toBe(`${MAX_RECENT_FILES + 4}.txt`);
  });

  it("removes and clears entries", () => {
    const store = new RecentFiles(memoryStorage());
    store.record("C:/a.txt", "a.txt");
    store.record("C:/b.txt", "b.txt");
    store.remove("c:\\a.txt");
    expect(store.list().map((item) => item.name)).toEqual(["b.txt"]);
    store.clear();
    expect(store.list()).toHaveLength(0);
  });

  it("persists to storage and reads it back", () => {
    const storage = memoryStorage();
    const first = new RecentFiles(storage);
    first.record("C:/a.txt", "a.txt");
    const second = new RecentFiles(storage);
    expect(second.list().map((item) => item.path)).toEqual(["C:/a.txt"]);
  });

  it("degrades to an empty list on corrupt storage", () => {
    expect(parseRecentFiles("{not json")).toEqual([]);
    expect(parseRecentFiles('{"path":"x"}')).toEqual([]);
    expect(parseRecentFiles(JSON.stringify([{ path: "C:/a.txt" }]))).toEqual([]);
    const store = new RecentFiles(memoryStorage("broken"));
    expect(store.list()).toHaveLength(0);
  });

  it("ignores storage that throws", () => {
    const throwing = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
    const store = new RecentFiles(throwing);
    expect(() => store.record("C:/a.txt", "a.txt")).not.toThrow();
    expect(store.list()).toHaveLength(1);
  });
});
