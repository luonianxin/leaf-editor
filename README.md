<div align="center">

<img src="public/leaf.svg" width="76" alt="Leaf">

# Leaf · 轻页

**专注本地文本与 Markdown 的轻量桌面编辑器**

需要时打开，打开后编辑，保存时可靠。

[![Latest release](https://img.shields.io/github/v/release/luonianxin/leaf-editor?display_name=tag&sort=semver&color=2f855a)](https://github.com/luonianxin/leaf-editor/releases/latest)
![Platform](https://img.shields.io/badge/platform-Windows%20x64-0078D4)
![License](https://img.shields.io/badge/license-Apache--2.0-blue)
[![CI](https://github.com/luonianxin/leaf-editor/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/luonianxin/leaf-editor/actions/workflows/ci.yml)

[**下载最新版（Windows x64 便携包）**](https://github.com/luonianxin/leaf-editor/releases/latest) · [English](README.en.md) · [更新日志](CHANGELOG.md) · [已知限制](docs/LIMITATIONS.md)

![Leaf 主界面](docs/assets/screenshots/leaf-light.png)

</div>

## 为什么做 Leaf

起点很简单：只是想打开一个文本文件，却觉得编辑器启动等待太久，甚至需要靠后台预热来改善体验。

Leaf 把编辑器带回最朴素的用途：**需要时打开，打开后编辑，保存时可靠。** 不为一个本地文本文件加载数据库、AI、插件市场或更新服务，也不依赖托盘常驻、开机启动和后台预热。

基于 **Rust + Tauri 2 + Vue 3 + CodeMirror 6** 构建，采用 Apache-2.0 开源许可证。Leaf 最初在 DBX 源码目录中探索实现，借鉴其 CodeMirror 标签状态、编码读写、保存冲突和外部变化处理实践，随后拆分为独立应用。

## 功能亮点

- **轻量本地编辑**：多标签，每个标签独立保留撤销历史、选区和滚动位置；无后台驻留、无 HTTP 服务。
- **可靠的保存**：同目录临时文件 + flush/sync + 原子替换（Windows 已有文件使用 `ReplaceFileW`）；保存前校验磁盘 hash，冲突时提示而不是静默覆盖。
- **编码与换行**：UTF-8、UTF-8 BOM、UTF-16 LE/BE、GBK；LF、CRLF、CR 原样读写。
- **Markdown 可编辑预览**：源码与预览共用同一份 CodeMirror 文档，不做 HTML→Markdown 全文转换；GFM 表格、列对齐、行内格式、桌面版相对图片、代码块语言高亮与复制、YAML front matter 属性卡片、Mermaid 本地按需渲染。
- **文件与大纲**：应用内文件/目录选择器、按需展开的目录树、文件/大纲双视图、最近打开、查找替换与跳行。
- **安静的界面**：浅色 / 深色主题，Markdown 格式工具栏与快捷键，清晰选区高亮，尊重系统「减少动态效果」。

![预览模式滚动演示](docs/assets/demo.gif)

<div align="center">

![表格与 Mermaid 预览](docs/assets/screenshots/leaf-features.png)

*预览模式：GFM 表格、Mermaid 图表与代码块*

</div>

![深色主题](docs/assets/screenshots/leaf-dark.png)

桌面版 Markdown 预览支持加载文档目录下的相对图片；远程图片、绝对路径和不安全路径保持占位，不会自动联网读取。

### 常用快捷键

| 快捷键 | 功能 |
| --- | --- |
| Ctrl+N / Ctrl+O | 新建 / 打开文件 |
| Ctrl+Shift+O | 打开目录（桌面版） |
| Ctrl+S / Ctrl+Shift+S | 保存 / 另存为 |
| Ctrl+F / Ctrl+G | 查找替换 / 跳行 |
| Ctrl+Z / Ctrl+Y | 撤销 / 重做 |
| Ctrl+1 / Ctrl+2 | Markdown 一级 / 二级标题 |
| Ctrl+B / Ctrl+I / Ctrl+K | Markdown 加粗 / 斜体 / 链接 |

Markdown 快捷键在编辑器获得焦点、语言为 Markdown 时生效。标题操作作用于当前行或选中行，不必选中整行。工具栏与快捷键使用同一编辑事务。

## 下载与运行

前往 [Releases](https://github.com/luonianxin/leaf-editor/releases/latest) 下载 `Leaf-<版本>-windows-x64-portable.zip` 与对应的 `.sha256` 文件。便携包约 4 MB，仓库不提交 EXE 或构建产物。

1. 将整个 ZIP 解压到可写目录，不要直接在 ZIP 内运行。
2. 保存并退出旧版 Leaf，再双击 `Leaf.exe`。
3. 需要系统已有 Microsoft Edge WebView2 Runtime；包不内置 Runtime（Windows 11 通常已有）。
4. `portable.flag` 启用包旁 `data/webview` 存储主题与 WebView 数据。

> 程序目前未签名；不要为运行 Leaf 关闭 Windows 安全保护。当前仅提供 Windows x64 版本。

## 与常见编辑器的定位差异

| | Leaf · 轻页 | Notepad++ | Typora | Obsidian |
| --- | --- | --- | --- | --- |
| 定位 | 本地文本 + Markdown 轻量编辑器 | 通用文本 / 代码编辑器 | Markdown 写作 | 知识库 / 笔记 |
| 许可 | Apache-2.0 开源 | GPL 开源 | 闭源商业 | 闭源商业 |
| 平台 | Windows x64（当前） | Windows | 跨平台 | 跨平台 |
| Markdown 可视编辑 | 源码与可编辑预览共用同一文档 | 需要插件 | 所见即所得 | 阅读视图 / 实时预览 |
| 本地文件模型 | 直接读写原文件 | 直接读写原文件 | 直接读写原文件 | 以仓库（Vault）为中心 |
| 其他 | GBK / UTF-16、Mermaid、原子保存 | 插件生态丰富 | 导出与主题丰富 | 双链、图谱、插件 |

Leaf 不追求功能数量；它关心的是打开即用、保存安全、不打扰。**轻量冷启动是设计目标，不是已经证明的性能优势**：尚未完成与 EditPlus 等编辑器的同机冷启动基准，不宣称 Leaf 比它们更快。

## 从源码运行

前置条件：Node.js 22.13+、pnpm 10；桌面构建另外需要 Rust MSVC 工具链、Visual Studio C++ Build Tools、Windows SDK 和系统 WebView2。

```bash
git clone https://github.com/luonianxin/leaf-editor.git
cd leaf-editor
pnpm install --frozen-lockfile
pnpm dev:web          # 浏览器预览
pnpm dev              # Tauri 桌面开发版
```

```bash
pnpm build            # 类型检查 + 前端生产构建
pnpm build:desktop    # Windows x64 Release EXE
pnpm package:portable # 构建 + 许可收集 + 便携 ZIP
```

生成物在 `releases/`，包含 EXE、使用说明、许可证、来源声明、所需第三方源码材料、文件清单及 SHA-256 校验文件。独立仓库不依赖父目录的 DBX 工程。正式 Release 使用内嵌前端协议，不启动 Vite/HTTP 服务。开发端口默认从 1430 起、浏览器测试从 1470 起实际绑定可用端口；占用时跳过，**不会停止其他服务**。可以用 `LEAF_PORT` 或 `--port` 指定开发起始端口。

## 验证与贡献

```bash
pnpm test
pnpm test:ports
pnpm test:packaging
pnpm test:e2e
pnpm test:native
pnpm test:native:profile /absolute/path/to/extracted/Leaf.exe
pnpm test:native:ui /absolute/path/to/extracted/Leaf.exe
```

原生 UI 测试会拒绝在已有 Leaf 窗口运行时启动，不主动关闭你的编辑窗口。测试截图和临时文件位于被 Git 忽略的 `artifacts/`。

欢迎提交问题与改进，参与方式见 [CONTRIBUTING.md](CONTRIBUTING.md)。报告文件读写问题时，请尽可能使用脱敏的最小样本，说明编码、换行符、系统版本和复现步骤；不要上传真实凭据、私人文档或 WebView 用户数据。涉及保存机制的改动，请同时提供字节保真和失败不丢内容的测试。

## 内容安全与边界

- Markdown 原始 HTML 不执行、图片仅占位、链接不导航；Mermaid 在本地按需渲染，不向外部服务发送图表源码。
- 保存使用同目录临时文件、flush/sync 与原子发布；不做跨进程原子 CAS，不能阻止所有外部写入竞态。
- 最大单文件 16 MiB；超过 2 MiB 跳过语法和大纲解析；超大文档与表格保留源码编辑。
- 浏览器预览只能导出副本；正常关闭保护不等于崩溃恢复，重要编辑请及时保存。

完整的边界、已知限制与版本验收记录见 [docs/LIMITATIONS.md](docs/LIMITATIONS.md) 和 [VERIFICATION.md](VERIFICATION.md)。

## 项目结构

```text
src/core/             文档模型、目录树、大纲与保存状态
src/editor/           CodeMirror、Markdown 视觉模式与格式事务
src/components/       文件选择器与界面组件
src/platform/         桌面 / 浏览器文件适配
src-tauri/file-core/  独立 Rust 文件读写核心
src-tauri/src/        Tauri 命令、窗口、单实例与监听
scripts/              构建、打包、许可与验收工具
docs/                 研究记录、版本规格与限制说明
```

## 许可与致谢

Leaf 使用 [Apache License 2.0](LICENSE)。感谢 [DBX](https://github.com/t8y2/dbx) 提供的编辑器实践参考，以及 Tauri、Vue、CodeMirror、Marked、Tailwind CSS 和 daisyUI 等项目。

来源和适用声明见 [NOTICE](NOTICE)。第三方依赖分别遵循其自身许可证，收集方式及限制见 [licenses/README.md](licenses/README.md)。
