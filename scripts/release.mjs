import { execSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LEAF_CRATES = new Set(["leaf-editor", "leaf-file-core"]);

/** Replace only the top-level `"version"` key, leaving dependency ranges untouched. */
export function bumpJsonVersion(text, version) {
  return text.replace(/^(\s*)"version":\s*"[^"]*"/m, `$1"version": "${version}"`);
}

/** Replace only the `[package]` version line, not dependency versions. */
export function bumpCargoToml(text, version) {
  return text.replace(/^version = "[^"]*"$/m, `version = "${version}"`);
}

/** Bump only Leaf's own crates in Cargo.lock; third-party crates may share the number. */
export function bumpCargoLock(text, version) {
  const lines = text.split("\n");
  let name;
  for (let index = 0; index < lines.length; index += 1) {
    const nameMatch = /^name = "([^"]+)"$/.exec(lines[index]);
    if (nameMatch) {
      name = nameMatch[1];
      continue;
    }
    if (name && /^version = "[^"]*"$/.test(lines[index])) {
      if (LEAF_CRATES.has(name)) lines[index] = `version = "${version}"`;
      name = undefined;
    }
  }
  return lines.join("\n");
}

/** Insert a `## <version> · <date>` section after the title, unless it already exists. */
export function changelogWithVersion(text, version, date, notes) {
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`^## ${escaped} `, "m").test(text)) return text;
  const section = `## ${version} · ${date}\n\n${notes.trim()}\n\n`;
  return text.replace(/^# 更新日志\n\n/m, `# 更新日志\n\n${section}`);
}

function run(command) {
  console.log(`\n> ${command}`);
  execSync(command, { cwd: root, stdio: "inherit" });
}

function usage() {
  return [
    "用法：pnpm release <x.y.z> [options]",
    "",
    "  --notes <file>    用文件内容作为新版本 CHANGELOG 段落",
    "  --skip-tests      跳过 pnpm check 与 pnpm test",
    "  --skip-package    只同步版本号，不执行打包",
    "",
    "示例：pnpm release 0.7.4 --notes release-notes.md",
  ].join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  const version = args.find((arg) => /^\d+\.\d+\.\d+$/.test(arg));
  if (!version) {
    console.error(usage());
    process.exitCode = 1;
    return;
  }
  const notesIndex = args.indexOf("--notes");
  const notesFile = notesIndex >= 0 ? args[notesIndex + 1] : undefined;
  if (notesIndex >= 0 && !notesFile) throw new Error("--notes 需要一个文件路径");
  const notes = notesFile ? await readFile(join(root, notesFile), "utf8") : `- 版本同步为 ${version}。`;
  const skipTests = args.includes("--skip-tests");
  const skipPackage = args.includes("--skip-package");
  const date = new Date().toLocaleDateString("sv-SE");

  const files = {
    package: join(root, "package.json"),
    tauri: join(root, "src-tauri/tauri.conf.json"),
    cargo: join(root, "src-tauri/Cargo.toml"),
    core: join(root, "src-tauri/file-core/Cargo.toml"),
    lock: join(root, "src-tauri/Cargo.lock"),
    changelog: join(root, "CHANGELOG.md"),
  };

  await writeFile(files.package, bumpJsonVersion(await readFile(files.package, "utf8"), version));
  await writeFile(files.tauri, bumpJsonVersion(await readFile(files.tauri, "utf8"), version));
  await writeFile(files.cargo, bumpCargoToml(await readFile(files.cargo, "utf8"), version));
  await writeFile(files.core, bumpCargoToml(await readFile(files.core, "utf8"), version));
  await writeFile(files.lock, bumpCargoLock(await readFile(files.lock, "utf8"), version));
  await writeFile(files.changelog, changelogWithVersion(await readFile(files.changelog, "utf8"), version, date, notes));
  console.log(`已同步版本 ${version}：package.json、tauri.conf.json、Cargo.toml ×2、Cargo.lock、CHANGELOG.md`);

  if (!skipTests) {
    run("pnpm check");
    run("pnpm test");
  } else {
    console.log("已跳过类型检查与单测（--skip-tests）。");
  }

  if (!skipPackage) {
    run("pnpm package:portable");
  } else {
    console.log("已跳过打包（--skip-package）。");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
