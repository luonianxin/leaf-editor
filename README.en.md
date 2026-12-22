<div align="center">

<img src="public/leaf.svg" width="76" alt="Leaf">

# Leaf

**A lightweight local text and Markdown desktop editor**

Open when needed, edit right away, save reliably.

[![Latest release](https://img.shields.io/github/v/release/luonianxin/leaf-editor?display_name=tag&sort=semver&color=2f855a)](https://github.com/luonianxin/leaf-editor/releases/latest)
![Platform](https://img.shields.io/badge/platform-Windows%20x64-0078D4)
![License](https://img.shields.io/badge/license-Apache--2.0-blue)
[![CI](https://github.com/luonianxin/leaf-editor/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/luonianxin/leaf-editor/actions/workflows/ci.yml)

[**Download latest (Windows x64 portable)**](https://github.com/luonianxin/leaf-editor/releases/latest) · [中文](README.md) · [Changelog](CHANGELOG.md) · [Limitations](docs/LIMITATIONS.md)

![Leaf main window](docs/assets/screenshots/leaf-light.png)

</div>

## Why Leaf

It started with a simple frustration: opening a plain text file should not take seconds or require background pre-warming.

Leaf goes back to the basics of a text editor: **open when needed, edit, and save reliably.** No database, AI, plugin marketplace, or updater daemon for a local text file. No tray process, no auto-start, no idle pre-warming.

Built with **Rust + Tauri 2 + Vue 3 + CodeMirror 6** and licensed under Apache-2.0. Leaf began as an exploration inside the [DBX](https://github.com/t8y2/dbx) source tree and was later split into a standalone application.

## Highlights

- **Lightweight local editing**: multi-tab editing with independent undo history, selections, and scroll positions; no background service and no HTTP listener.
- **Reliable saves**: same-directory temp file, flush/sync, and atomic replace (`ReplaceFileW` for existing Windows files). Disk hashes are checked before saving; conflicts are surfaced instead of silently overwritten.
- **Encodings and line endings**: UTF-8, UTF-8 BOM, UTF-16 LE/BE, and GBK; LF, CRLF, and CR preserved byte-for-byte.
- **Editable Markdown preview**: source and preview share one CodeMirror document, with no HTML→Markdown round trip. GFM tables, column alignment, inline formatting, highlighted code blocks with copy, and local Mermaid rendering on demand.
- **Files and outline**: in-app file/directory picker, lazy directory tree, file/outline views, recent files, find & replace, and go-to-line.
- **Quiet UI**: light and dark themes, a Markdown formatting toolbar, keyboard shortcuts, clear selection highlighting, and reduced-motion support.

![Preview mode scroll demo](docs/assets/demo.gif)

<div align="center">

![Tables and Mermaid preview](docs/assets/screenshots/leaf-features.png)

*Preview mode: GFM table, Mermaid diagram, and code block*

</div>

![Dark theme](docs/assets/screenshots/leaf-dark.png)

## Download

Get `Leaf-<version>-windows-x64-portable.zip` and the matching `.sha256` file from [Releases](https://github.com/luonianxin/leaf-editor/releases/latest). The portable ZIP is about 4 MB; build artifacts are not committed to the repository.

1. Extract the whole ZIP into a writable directory; do not run it from inside the ZIP.
2. Close any older Leaf instance, then run `Leaf.exe`.
3. Requires the Microsoft Edge WebView2 Runtime (usually already present on Windows 11); the runtime is not bundled.
4. `portable.flag` keeps theme and WebView data in `data/webview` next to the executable.

> The binary is currently unsigned. Do not disable Windows security protections to run Leaf. Only Windows x64 builds are available at the moment.

## How Leaf compares

| | Leaf | Notepad++ | Typora | Obsidian |
| --- | --- | --- | --- | --- |
| Focus | Lightweight local text + Markdown editor | General text/code editor | Markdown writing | Knowledge base / notes |
| License | Apache-2.0 (open source) | GPL (open source) | Proprietary | Proprietary |
| Platform | Windows x64 (currently) | Windows | Cross-platform | Cross-platform |
| Visual Markdown | Editable preview over the same source document | Plugins required | WYSIWYG | Reading view / live preview |
| File model | Reads and writes original files directly | Direct file access | Direct file access | Vault-centric |
| Extras | GBK/UTF-16, Mermaid, atomic saves | Rich plugin ecosystem | Exports and themes | Backlinks, graph, plugins |

Leaf is not trying to win on feature count. It cares about opening quickly, saving safely, and staying out of the way. **Lightweight cold start is a design goal, not a proven benchmark yet**: Leaf has not been benchmarked side by side against editors such as EditPlus, and makes no claim to be faster.

## Build from source

Prerequisites: Node.js 22.13+, pnpm 10; desktop builds also need the Rust MSVC toolchain, Visual Studio C++ Build Tools, Windows SDK, and the system WebView2 runtime.

```bash
git clone https://github.com/luonianxin/leaf-editor.git
cd leaf-editor
pnpm install --frozen-lockfile
pnpm dev:web          # browser preview
pnpm dev              # Tauri desktop development build
```

```bash
pnpm build            # type check + production frontend build
pnpm build:desktop    # Windows x64 Release EXE
pnpm package:portable # build + license collection + portable ZIP
```

Outputs land in `releases/` with the executable, usage notes, licenses, source notices, manifest, and SHA-256 checksums. The standalone repository does not depend on a parent DBX checkout. Production releases embed the frontend over a custom protocol and do not start Vite or an HTTP server. Development ports start at 1430 and browser tests at 1470; occupied ports are skipped rather than stopping other services. Use `LEAF_PORT` or `--port` to pick a starting port.

## Testing and contributing

```bash
pnpm test
pnpm test:ports
pnpm test:packaging
pnpm test:e2e
pnpm test:native
pnpm test:native:profile /absolute/path/to/extracted/Leaf.exe
pnpm test:native:ui /absolute/path/to/extracted/Leaf.exe
```

Native UI tests refuse to start while another Leaf window is open and never close your editing windows. Screenshots and temporary files go to the git-ignored `artifacts/` directory.

Issues and contributions are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md) (Chinese). When reporting file I/O issues, include a minimal sanitized sample, encoding, line endings, OS version, and reproduction steps. Never upload credentials, private documents, or WebView user data. Changes to the save path should include byte-fidelity and no-data-loss tests.

## Content safety and boundaries

- Raw HTML in Markdown is never executed; images are placeholders and links do not navigate. Mermaid renders locally on demand and diagram source is never sent to external services.
- Saves use a same-directory temp file, flush/sync, and atomic publish; this is not a cross-process atomic CAS and cannot prevent every external-write race.
- Single files are limited to 16 MiB; syntax highlighting and outline parsing are skipped above 2 MiB; oversized documents and tables fall back to source editing.
- Browser preview can only export copies; normal close protection is not crash recovery. Save important edits promptly.

See [docs/LIMITATIONS.md](docs/LIMITATIONS.md) (Chinese) and [VERIFICATION.md](VERIFICATION.md) for the full list and version acceptance records.

## Project layout

```text
src/core/             document model, directory tree, outline, save state
src/editor/           CodeMirror, Markdown visual mode, formatting transactions
src/components/       picker and UI components
src/platform/         desktop / browser file adapters
src-tauri/file-core/  standalone Rust file I/O core
src-tauri/src/        Tauri commands, window, single instance, watcher
scripts/              build, packaging, license, and verification tooling
docs/                 research notes, version specs, and limitations
```

## License and credits

Leaf is licensed under the [Apache License 2.0](LICENSE). Thanks to [DBX](https://github.com/t8y2/dbx) for editor implementation references, and to Tauri, Vue, CodeMirror, Marked, Tailwind CSS, and daisyUI.

See [NOTICE](NOTICE) for attribution. Third-party dependencies follow their own licenses; collection details and limitations are in [licenses/README.md](licenses/README.md).
