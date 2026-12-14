export interface UpdateInfo {
  version: string;
  url: string;
}

export const LATEST_RELEASE_URL = "https://api.github.com/repos/luonianxin/leaf-editor/releases/latest";

export function compareVersions(a: string, b: string): number {
  const parts = (value: string): number[] =>
    value.replace(/^v/i, "").split(/[.+-]/).slice(0, 3).map((part) => Number.parseInt(part, 10) || 0);
  const left = parts(a);
  const right = parts(b);
  for (let index = 0; index < 3; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return difference > 0 ? 1 : -1;
  }
  return 0;
}

export async function checkForUpdate(
  currentVersion: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<UpdateInfo | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(LATEST_RELEASE_URL, {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!response.ok) return null;
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object") return null;
    const record = payload as { tag_name?: unknown; html_url?: unknown };
    const version = typeof record.tag_name === "string" ? record.tag_name.replace(/^v/i, "") : "";
    const url = typeof record.html_url === "string" ? record.html_url : "";
    if (!version || !url) return null;
    return compareVersions(version, currentVersion) > 0 ? { version, url } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
