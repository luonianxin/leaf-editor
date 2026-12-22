# 发布与分发说明

## 自动发布

推送 `v*` 标签会触发 `.github/workflows/release.yml`：在 `windows-latest` 上安装 Rust（含 `rust-docs` 以便收集标准库声明）、安装 pnpm 依赖、执行 `pnpm package:portable`，随后把 `releases/Leaf-<version>-windows-x64-portable.zip` 与 `.sha256` 上传到对应 Release（不存在时创建）。

版本号与 CHANGELOG 由 `scripts/release.mjs` 统一处理；本地不执行打包，由标签触发的 GitHub Actions 构建：

```bash
pnpm release 0.7.6 --notes notes.md   # 同步版本、检查、测试；不在本地打包
git tag v0.7.6 && git push origin v0.7.6
```

CI 工作流 `.github/workflows/ci.yml` 在 push / PR / 手动触发时运行类型检查、单元测试、生产构建、端口测试与浏览器端到端测试（Linux），以及打包测试和 Rust 文件核心测试（Windows）。

## WinGet 清单（待提交）

`packaging/winget/` 已按当前 0.7.6 发布包准备好清单草稿。提交到 [microsoft/winget-pkgs](https://github.com/microsoft/winget-pkgs) 前需：

1. 确认 Release 附件 URL 与 SHA-256 仍为清单值（`releases/*.sha256` 可核对）。
2. 将四个文件放到 `manifests/l/luonianxin/Leaf/0.7.6/` 目录结构中。
3. 在 winget-pkgs fork 中用 `wingetcreate validate` 或官方校验器检查后提交 PR。

升级版本时更新 `PackageVersion`、`RelativeFilePath`、`InstallerUrl` 与 `InstallerSha256` 四处字段。

## Scoop 清单

`packaging/scoop/leaf.json` 可作为自建 bucket 的 manifest 使用（`extract_dir` 与发布 ZIP 内部目录一致，已配置 `checkver` / `autoupdate`）。

## Release 正文

Release 说明面向使用者：先写这一版解决的场景，再列出变化；界面变化尽量配截图或 GIF（可使用 `docs/assets/` 下的素材或新截取），避免只贴提交日志。

## 后续可选项

- 代码签名：可评估 SignPath 等面向开源项目的免费签名方案，缓解 Windows SmartScreen 提示。
- 安装包：在 `src-tauri` 中启用 NSIS / MSI bundle，提供开始菜单和文件关联。
- 跨平台构建：在 Release 工作流增加 macOS / Linux 矩阵并分别验证。
