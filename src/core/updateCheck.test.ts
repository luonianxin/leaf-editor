import { describe, expect, it, vi } from "vitest";
import { checkForUpdate, compareVersions } from "./updateCheck";

describe("compareVersions", () => {
  it("orders numeric segments and ignores a leading v", () => {
    expect(compareVersions("0.7.4", "0.7.3")).toBe(1);
    expect(compareVersions("0.7.3", "0.7.3")).toBe(0);
    expect(compareVersions("0.6.9", "0.7.0")).toBe(-1);
    expect(compareVersions("v1.0.0", "0.9.9")).toBe(1);
    expect(compareVersions("0.10.0", "0.9.9")).toBe(1);
  });
});

describe("checkForUpdate", () => {
  it("returns a newer release", async () => {
    const url = "https://github.com/luonianxin/leaf-editor/releases/tag/v0.7.4";
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ tag_name: "v0.7.4", html_url: url }), { status: 200 }));
    await expect(checkForUpdate("0.7.3", fetchImpl as unknown as typeof fetch)).resolves.toEqual({ version: "0.7.4", url });
  });

  it("ignores the current or an older release", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ tag_name: "v0.7.3", html_url: "https://example.com" }), { status: 200 }));
    await expect(checkForUpdate("0.7.3", fetchImpl as unknown as typeof fetch)).resolves.toBeNull();
  });

  it("fails quietly for HTTP errors, bad payloads and network failures", async () => {
    const notFound = vi.fn(async () => new Response("nope", { status: 404 }));
    const badPayload = vi.fn(async () => new Response(JSON.stringify({ tag_name: 42 }), { status: 200 }));
    const offline = vi.fn(async () => { throw new Error("offline"); });
    await expect(checkForUpdate("0.7.3", notFound as unknown as typeof fetch)).resolves.toBeNull();
    await expect(checkForUpdate("0.7.3", badPayload as unknown as typeof fetch)).resolves.toBeNull();
    await expect(checkForUpdate("0.7.3", offline as unknown as typeof fetch)).resolves.toBeNull();
  });
});
