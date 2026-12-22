import type { Extension } from "@codemirror/state";
import { EditorState } from "@codemirror/state";
import { syntaxTree } from "@codemirror/language";
import { describe, expect, it } from "vitest";
import { LANGUAGES, languageFor, loadLanguage } from "./languages";

function treeNames(text: string, extension: Extension): Set<string> {
  const state = EditorState.create({ doc: text, extensions: [extension] });
  const names = new Set<string>();
  syntaxTree(state).iterate({ enter: (node) => { names.add(node.name); } });
  return names;
}

describe("language mapping", () => {
  it("maps shell script extensions to bash", () => {
    expect(languageFor("deploy.sh")).toBe("bash");
    expect(languageFor("run.bash")).toBe("bash");
    expect(languageFor("env.zsh")).toBe("bash");
  });

  it("keeps sql mapping intact", () => {
    expect(languageFor("schema.sql")).toBe("sql");
  });

  it("exposes sql and bash in the language picker", () => {
    const values = LANGUAGES.map((language) => language.value);
    expect(values).toContain("sql");
    expect(values).toContain("bash");
  });
});

describe("language grammars", () => {
  it("tokenizes bash keywords", async () => {
    const names = treeNames("if [ -f x ]; then echo hi; fi", await loadLanguage("bash"));
    expect(names.has("keyword")).toBe(true);
  });

  it("tokenizes sql keywords", async () => {
    const names = treeNames("SELECT * FROM users WHERE id = 1;", await loadLanguage("sql"));
    expect(names.has("Keyword")).toBe(true);
  });

  it("loads the YAML grammar used by Markdown fenced blocks", async () => {
    const names = treeNames("title: Leaf\noptions:\n  draft: false", await loadLanguage("yaml"));
    expect(names.has("Pair")).toBe(true);
    expect(names.has("Key")).toBe(true);
  });
});
