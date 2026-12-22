import { describe, expect, it } from "vitest";
import { extractMarkdownFrontmatter } from "./frontmatter";

describe("extractMarkdownFrontmatter", () => {
  it("extracts fields and preserves the body", () => {
    expect(extractMarkdownFrontmatter("---\ntitle: Leaf\ntags: [one, two]\n---\n\n# Body")).toEqual({
      raw: "---\ntitle: Leaf\ntags: [one, two]\n---",
      body: "\n# Body",
      fields: [{ key: "title", value: "Leaf" }, { key: "tags", value: "one, two" }],
      from: 0,
      to: 36,
    });
  });

  it("parses YAML comments, nested keys, lists, booleans and block strings", () => {
    const frontmatter = extractMarkdownFrontmatter("---\ntags:\n  - one\n  - two\noptions:\n  draft: false\nsummary: |\n  First line\n  Second line\n---\nBody");
    expect(frontmatter?.fields).toEqual([
      { key: "tags", value: "one, two" },
      { key: "options.draft", value: "false" },
      { key: "summary", value: "First line\nSecond line" },
    ]);
  });

  it("supports CRLF and ignores incomplete or non-leading blocks", () => {
    expect(extractMarkdownFrontmatter("---\r\ntitle: Leaf\r\n---\r\nBody")?.body).toBe("Body");
    expect(extractMarkdownFrontmatter("before\n---\ntitle: Leaf\n---")).toBeUndefined();
    expect(extractMarkdownFrontmatter("---\ntitle: Leaf")).toBeUndefined();
  });
});
