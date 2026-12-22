# 参与 Leaf 开发

欢迎提交 Issue 和 Pull Request。Leaf 优先保证本地文件安全与编辑体验的简单可靠，功能数量不是目标。

## 开发环境

前置条件：Node.js 22.13+、pnpm 10；桌面构建还需要 Rust MSVC 工具链、Visual Studio C++ Build Tools、Windows SDK 和系统 WebView2。

```bash
pnpm install --frozen-lockfile
pnpm dev:web      # 浏览器预览
pnpm dev          # Tauri 桌面开发版
```

## 提交前检查

```bash
pnpm check        # vue-tsc 类型检查
pnpm test         # Vitest 单元测试
pnpm test:ports
pnpm test:packaging
pnpm test:e2e     # 需要本机 Google Chrome
pnpm test:native  # 需要 Rust MSVC 与 Windows SDK
```

改动打包、版本或保存逻辑时，请额外说明影响范围；涉及保存机制的改动必须包含字节保真与失败不丢内容的测试。浏览器端到端测试与原生 UI 测试会自行管理端口和临时目录。原生 UI 测试要求先关闭已有 Leaf 窗口。

## 代码约定

- 遵循现有目录结构与代码风格：`src/core/` 放文档模型与纯逻辑，`src/editor/` 放 CodeMirror 与 Markdown 编辑行为，`src/platform/` 隔离桌面与浏览器。
- 保存路径、冲突检测、外部修改提示只能通过现有 `workspace` 与 `file-core` 管线修改，不要绕过 hash 校验直接覆盖磁盘。
- 新增依赖前先确认可以用现有依赖实现；前端首屏体积需要保持克制，重模块使用按需加载。
- 界面文案使用中文，与现有界面保持一致；UI 改动请附上实际渲染截图（浅色和深色主题）。

## 报告问题

- 文件读写问题请提供脱敏的最小样本，并说明编码、换行符、系统版本和复现步骤。
- 不要上传真实凭据、私人文档或 WebView 用户数据。
- 使用 Issue 模板提交 Bug 或功能建议；长期讨论与使用问题可以使用 Discussions。

## 版本与打包说明

版本号与 CHANGELOG 由 `scripts/release.mjs` 统一处理：`pnpm release <x.y.z> --notes <file>`（本地不打包）。推送 `v*` 标签会触发 GitHub Actions 构建 Windows 便携包并附加到对应 Release；详见 [docs/packaging.md](docs/packaging.md)。

## 许可

提交贡献即表示你同意以 [Apache License 2.0](LICENSE) 许可你的贡献。
