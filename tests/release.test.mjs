import assert from "node:assert/strict";
import test from "node:test";
import { bumpCargoLock, bumpCargoToml, bumpJsonVersion, changelogWithVersion } from "../scripts/release.mjs";

test("bumps only the top-level JSON version", () => {
  const text = '{\n  "name": "leaf",\n  "version": "0.7.3",\n  "dependencies": { "react": "18.0.0" }\n}\n';
  const next = bumpJsonVersion(text, "0.8.0");
  assert.match(next, /"version": "0\.8\.0"/);
  assert.match(next, /"react": "18\.0\.0"/);
  assert.equal((next.match(/"version":/g) ?? []).length, 1);
});

test("bumps only the package version in Cargo.toml", () => {
  const text = '[package]\nname = "leaf-editor"\nversion = "0.7.3"\n\n[dependencies]\nserde = { version = "1" }\n';
  const next = bumpCargoToml(text, "0.8.0");
  assert.match(next, /^version = "0\.8\.0"$/m);
  assert.match(next, /serde = \{ version = "1" \}/);
});

test("bumps only Leaf crates in Cargo.lock, never third-party crates with the same number", () => {
  const text = [
    "[[package]]", 'name = "async-broadcast"', 'version = "0.7.2"', "",
    "[[package]]", 'name = "leaf-editor"', 'version = "0.7.3"', "dependencies = [", ' "leaf-file-core",', "]", "",
    "[[package]]", 'name = "leaf-file-core"', 'version = "0.7.3"', "",
    "[[package]]", 'name = "cfb"', 'version = "0.7.3"', "",
  ].join("\n");
  const next = bumpCargoLock(text, "0.8.0");
  assert.match(next, /name = "async-broadcast"\nversion = "0\.7\.2"/);
  assert.match(next, /name = "leaf-editor"\nversion = "0\.8\.0"/);
  assert.match(next, /name = "leaf-file-core"\nversion = "0\.8\.0"/);
  assert.match(next, /name = "cfb"\nversion = "0\.7\.3"/);
});

test("inserts a changelog section once", () => {
  const text = "# 更新日志\n\n## 0.7.3 · 2026-12-12\n\n- old\n";
  const next = changelogWithVersion(text, "0.8.0", "2026-12-20", "- new");
  assert.match(next, /## 0\.8\.0 · 2026-12-20\n\n- new/);
  assert.equal(changelogWithVersion(next, "0.8.0", "2026-12-20", "- again"), next);
});
