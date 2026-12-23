export interface FrontmatterField {
  key: string;
  value: string;
}

export interface MarkdownFrontmatter {
  raw: string;
  body: string;
  fields: FrontmatterField[];
  from: number;
  to: number;
}

function stripComment(value: string): string {
  let quote = "";
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if ((character === "'" || character === '"') && value[index - 1] !== "\\") quote = quote === character ? "" : quote || character;
    if (character === "#" && !quote && (index === 0 || /\s/.test(value[index - 1]!))) return value.slice(0, index).trimEnd();
  }
  return value.trim();
}

function unquote(value: string): string {
  if (value.length < 2) return value;
  if (value.startsWith('"') && value.endsWith('"')) {
    try { return JSON.parse(value); } catch { return value.slice(1, -1); }
  }
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replace(/''/g, "'");
  return value;
}

function scalarValue(value: string): string {
  const trimmed = stripComment(value);
  if (!trimmed) return "";
  if (trimmed === "null" || trimmed === "~") return "—";
  if (trimmed === "true" || trimmed === "false") return trimmed;
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const contents = trimmed.slice(1, -1).trim();
    return contents ? contents.split(",").map((item) => scalarValue(item)).join(", ") : "";
  }
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    const contents = trimmed.slice(1, -1).trim();
    return contents ? contents.split(",").map((item) => scalarValue(item)).join(", ") : "";
  }
  return unquote(trimmed);
}

function parseYamlFields(lines: readonly string[]): FrontmatterField[] {
  const fields = new Map<string, string[]>();
  const paths: { indent: number; key: string }[] = [];
  let multiline: { key: string; folded: boolean; indent: number; values: string[] } | undefined;

  const addValue = (key: string, value: string): void => {
    const values = fields.get(key) ?? [];
    values.push(value);
    fields.set(key, values);
  };

  for (const line of lines) {
    if (multiline) {
      const indent = line.match(/^\s*/)?.[0].length ?? 0;
      if (line.trim() && indent <= multiline.indent) {
        addValue(multiline.key, multiline.folded ? multiline.values.join(" ") : multiline.values.join("\n"));
        multiline = undefined;
      } else {
        multiline.values.push(line.trim());
        continue;
      }
    }
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const indent = line.match(/^\s*/)?.[0].length ?? 0;
    const content = line.trim();
    if (content === "...") break;
    if (content.startsWith("- ") || content === "-") {
      const parent = paths.at(-1);
      if (parent) addValue(parent.key, scalarValue(content.slice(1).trim()));
      continue;
    }
    const match = /^([^:]+):(?:\s*(.*))?$/.exec(content);
    if (!match) continue;
    const key = unquote(match[1]!.trim());
    while (paths.length && indent <= paths.at(-1)!.indent) paths.pop();
    const fullKey = [...paths.map((item) => item.key), key].join(".");
    const value = stripComment(match[2] ?? "");
    if (!value) {
      paths.push({ indent, key: fullKey });
      continue;
    }
    if (value === "|" || value === ">") {
      multiline = { key: fullKey, folded: value === ">", indent, values: [] };
      continue;
    }
    addValue(fullKey, scalarValue(value));
  }
  if (multiline) addValue(multiline.key, multiline.folded ? multiline.values.join(" ") : multiline.values.join("\n"));
  return [...fields].map(([key, values]) => ({ key, value: values.join(", ") }));
}

export function extractMarkdownFrontmatter(source: string): MarkdownFrontmatter | undefined {
  if (!source || source.split(/\r?\n/, 1)[0]!.trim() !== "---") return undefined;

  const lines = source.split(/\r?\n/);
  const lineBreak = source.includes("\r\n") ? "\r\n" : "\n";
  let offset = lines[0]!.length + lineBreak.length;

  for (let index = 1; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (line.trim() === "---") {
      const raw = source.slice(0, offset + line.length);
      const bodyStart = Math.min(source.length, raw.length + (index < lines.length - 1 ? lineBreak.length : 0));
      return { raw, body: source.slice(bodyStart), fields: parseYamlFields(lines.slice(1, index)), from: 0, to: raw.length };
    }
    offset += line.length + lineBreak.length;
  }
  return undefined;
}
