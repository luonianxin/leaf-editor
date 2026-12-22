import type { Extension } from "@codemirror/state";

export type LanguageId = "text" | "javascript" | "typescript" | "json" | "markdown" | "html" | "xml" | "yaml" | "sql" | "bash";
export const LANGUAGES: { value: LanguageId; label: string }[] = [
  { value: "text", label: "纯文本" }, { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" }, { value: "json", label: "JSON" },
  { value: "markdown", label: "Markdown" }, { value: "html", label: "HTML" },
  { value: "xml", label: "XML" }, { value: "yaml", label: "YAML" },
  { value: "sql", label: "SQL" }, { value: "bash", label: "Bash" },
];

export function languageFor(name: string): LanguageId {
  const extension = name.split(".").at(-1)?.toLowerCase();
  if (["js", "mjs", "cjs", "jsx"].includes(extension ?? "")) return "javascript";
  if (["ts", "tsx"].includes(extension ?? "")) return "typescript";
  if (["json", "jsonc"].includes(extension ?? "")) return "json";
  if (["md", "markdown"].includes(extension ?? "")) return "markdown";
  if (["html", "htm", "vue", "svelte"].includes(extension ?? "")) return "html";
  if (["xml", "svg"].includes(extension ?? "")) return "xml";
  if (["yaml", "yml"].includes(extension ?? "")) return "yaml";
  if (["sh", "bash", "zsh", "ksh", "bats"].includes(extension ?? "")) return "bash";
  return extension === "sql" ? "sql" : "text";
}

export async function loadLanguage(language: LanguageId): Promise<Extension> {
  switch (language) {
    case "javascript": return (await import("@codemirror/lang-javascript")).javascript({ jsx: true });
    case "typescript": return (await import("@codemirror/lang-javascript")).javascript({ typescript: true, jsx: true });
    case "json": return (await import("@codemirror/lang-json")).json();
    case "markdown": {
      const [{ markdown, markdownLanguage }, { LanguageDescription, LanguageSupport, StreamLanguage }] = await Promise.all([
        import("@codemirror/lang-markdown"),
        import("@codemirror/language"),
      ]);
      // Fenced grammars stay behind their own lazy loaders so they never enter
      // the Markdown bundle until a document uses that language.
      const codeLanguages = [
        LanguageDescription.of({
          name: "SQL",
          alias: ["sql"],
          load: () => import("@codemirror/lang-sql").then((module) => module.sql()),
        }),
        LanguageDescription.of({
          name: "Shell",
          alias: ["bash", "sh", "shell", "zsh", "ksh"],
          load: () => import("@codemirror/legacy-modes/mode/shell").then((module) => new LanguageSupport(StreamLanguage.define(module.shell))),
        }),
        LanguageDescription.of({
          name: "YAML",
          alias: ["yaml", "yml"],
          load: () => import("@codemirror/lang-yaml").then((module) => module.yaml()),
        }),
      ];
      return markdown({ base: markdownLanguage, codeLanguages });
    }
    case "html": return (await import("@codemirror/lang-html")).html();
    case "xml": return (await import("@codemirror/lang-xml")).xml();
    case "yaml": return (await import("@codemirror/lang-yaml")).yaml();
    case "sql": return (await import("@codemirror/lang-sql")).sql();
    case "bash": {
      const { LanguageSupport, StreamLanguage } = await import("@codemirror/language");
      const { shell } = await import("@codemirror/legacy-modes/mode/shell");
      return new LanguageSupport(StreamLanguage.define(shell));
    }
    default: return [];
  }
}
