<div align="center">
  <img src="plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Antigravity 原生 MCP App 插件：零上下文开销管理全局与项目级 MCP / Skill / Plugin</strong></p>
  <p>
    <a href="https://github.com/hankexu/agy-loadout/releases"><img src="https://img.shields.io/github/v/release/hankexu/agy-loadout?label=Release&color=2563eb" height="20" alt="Release" /></a>
    <a href="https://github.com/hankexu/agy-loadout/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/hankexu/agy-loadout/ci.yml?label=CI" height="20" alt="CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/hankexu/agy-loadout?label=License&color=16a34a" height="20" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Antigravity-MCP%20App-0f172a" height="20" alt="Antigravity MCP App" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933" height="20" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/Platform-macOS%20%7C%20Linux%20%7C%20Windows-475569" height="20" alt="Platform" />
  </p>
  <p><strong>简体中文</strong> | <a href="docs/README_ZH_TW.md">繁體中文</a> | <a href="README_EN.md">English</a> | <a href="docs/README_JA.md">日本語</a> | <a href="docs/README_KO.md">한국어</a> | <a href="docs/README_ES.md">Español</a> | <a href="docs/README_PT.md">Português</a> | <a href="docs/README_FR.md">Français</a> | <a href="docs/README_DE.md">Deutsch</a> | <a href="docs/README_RU.md">Русский</a> | <a href="docs/README_AR.md">العربية</a></p>
  <p>
    <a href="#主要功能">主要功能</a> |
    <a href="#全局与可选库机制">核心机制</a> |
    <a href="#安装与卸载">安装与卸载</a> |
    <a href="#本地开发">本地开发</a>
  </p>
</div>

> 基于 Antigravity 原生 MCP App 协议（`@modelcontextprotocol/ext-apps`）与官方目录发现机制构建，**不修改 `config.json`**，不破坏现有手写配置，原生同步 Antigravity 明暗主题。

---

## 主要功能

- **极低上下文开销**：仅暴露 1 个入口工具 `open_loadout` 挂载到左侧边栏与右侧辅助面板 `+` 菜单；其余所有读写工具均声明 `visibility: ["app"]`，**模型完全不可见，不占用任何对话上下文**。
- **全局管理（Global）**：
  - **MCP Servers**：一键在全局启用与可选仓库间切换，支持可视化新增 Stdio / Streamable HTTP 服务、二次确认删除，并对 `Authorization`、Token、API Key 等敏感字段默认脱敏展示。
  - **Skills**：搜索过滤、全局启停迁移，支持二次确认删除。
  - **Plugins**：展示每个插件内含的 MCP / Skill / Rule 数量，一键在全局与可选插件库间切换（自动保护 `agy-loadout` 自身）。
- **项目配置（Projects）**：
  - **自动发现全部项目**：自动读取 `~/.gemini/config/projects/*.json`，列出所有本地项目（自动去重与过滤虚拟 sidecar），无需手动逐个添加路径。
  - **三板块独立管理**：右侧按 **MCP Servers**、**Skills**、**Plugins** 独立分板块，一目了然。
  - **一键转按项目控制**：对当前全局生效的任意 MCP / Skill / Plugin，支持一键 **「仅本项目启用」** 或 **「转入可选库」**，绝不污染其他项目仓库。
  - **无损合并写入**：仅更新 `.agents/plugins.json` 与 `.agents/skills.json` 中指向可选仓库的条目，完整保留你手写的 `inherits` 与其他自定义 `entries`；取消勾选为空时自动清理。
  - **项目专属配置**：直接扫描项目原生的 `.agents/plugins/` 与 `.agents/skills/`，支持新建/删除项目专属 MCP 及删除项目原生 Skill。
- **11 种界面语言 + RTL 适配**：内置简体中文、繁體中文、English、日本語、한국어、Español、Português、Français、Deutsch、Русский、العربية（含 `dir="rtl"` 镜像排版），自动跟随 Antigravity 宿主语言并持久化用户选择。
- **更新检测与自动更新**：内置 GitHub Releases 版本检测（6 小时缓存防限流）、顶部版本徽章与更新日志预览，支持面板内一键热更新及可选的「自动检查更新 / 发现新版本自动更新」开关。
- **安全写入保障**：所有 JSON 写入均采用原子写入；首次改动 `~/.gemini/config/mcp_config.json` 自动生成 `.agy-loadout.bak` 备份。

---

## 全局与可选库机制

Antigravity 原生规则规定：全局目录中的配置会对所有项目生效，且项目级 `exclude` 无法屏蔽全局继承项。**AGY Loadout** 通过引入两个本地可选仓库，无痛实现「按项目按需加载」：

| 范围 | 目录 / 文件 | 行为说明 |
| :--- | :--- | :--- |
| **全局启用** | `~/.gemini/config/mcp_config.json`<br>`~/.gemini/config/skills/`<br>`~/.gemini/config/plugins/` | 所有项目默认加载 |
| **可选仓库** | `~/.gemini/optional-plugins/`<br>`~/.gemini/optional-skills/` | 默认不加载；在「项目配置」中勾选后，通过 `<项目>/.agents/plugins.json` 或 `skills.json` 的 `include_only` 按需挂载到指定项目 |

---

## 安装与卸载

> 环境要求：已安装 Antigravity 与 Node.js `>= 20`。一键安装脚本默认直接下载 Release 预构建包，**无需 `git`、`npm install` 或管理员权限**（Windows 原生调用 `node`，无需 Git Bash）。

### 方式一：直接发给 Antigravity Agent 自动安装（推荐）

在 Antigravity 对话中发送：

```text
请帮我安装 AGY Loadout 插件：执行 curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

### 方式二：终端一键安装

**macOS / Linux：**

```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell)：**

```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

### 方式三：克隆源码本地构建安装

```bash
git clone https://github.com/hankexu/agy-loadout.git
cd agy-loadout
npm install
npm run install:plugin
```

安装完成后，在 Antigravity 的 **左侧边栏** 或 **右侧辅助面板 `+` 菜单** 中打开 **AGY Loadout** 即可（若未立即出现，在 MCP Servers 设置中刷新 `agy-loadout_loadout` 或重载窗口即可）。

### 卸载

**macOS / Linux：**

```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

**Windows (PowerShell)：**

```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.ps1 | iex
```

> 卸载仅移除 `~/.gemini/config/plugins/agy-loadout/`，不会删除你的 `~/.gemini/optional-plugins/`、`~/.gemini/optional-skills/` 或项目内的 `.agents/` 配置。

---

## 本地开发

```bash
npm install
npm run typecheck   # TypeScript 严格类型检查
npm run build       # 构建单文件 UI (dist/app.html) 与 Server (dist/server.mjs)
npm test            # 运行端到端协议与文件存储测试
npm run install:plugin
```

## License

[MIT](LICENSE)
