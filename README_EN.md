<div align="center">
  <img src="plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Native Antigravity MCP App Plugin for Global &amp; Per-Project MCP / Skill / Plugin Management</strong></p>
  <p>
    <a href="https://github.com/hankexu/agy-loadout/releases"><img src="https://img.shields.io/github/v/release/hankexu/agy-loadout?label=Release&color=2563eb" height="20" alt="Release" /></a>
    <a href="https://github.com/hankexu/agy-loadout/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/hankexu/agy-loadout/ci.yml?label=CI" height="20" alt="CI" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/hankexu/agy-loadout?label=License&color=16a34a" height="20" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Antigravity-MCP%20App-0f172a" height="20" alt="Antigravity MCP App" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933" height="20" alt="Node.js >= 20" />
    <img src="https://img.shields.io/badge/Platform-macOS%20%7C%20Linux%20%7C%20Windows-475569" height="20" alt="Platform" />
  </p>
  <p><a href="README.md">简体中文</a> | <a href="docs/README_ZH_TW.md">繁體中文</a> | <strong>English</strong> | <a href="docs/README_JA.md">日本語</a> | <a href="docs/README_KO.md">한국어</a> | <a href="docs/README_ES.md">Español</a> | <a href="docs/README_PT.md">Português</a> | <a href="docs/README_FR.md">Français</a> | <a href="docs/README_DE.md">Deutsch</a> | <a href="docs/README_RU.md">Русский</a> | <a href="docs/README_AR.md">العربية</a></p>
  <p>
    <a href="#features">Features</a> |
    <a href="#how-it-works">How It Works</a> |
    <a href="#installation--uninstall">Installation &amp; Uninstall</a> |
    <a href="#development">Development</a>
  </p>
</div>

> Built on the native Antigravity MCP App protocol (`@modelcontextprotocol/ext-apps`) and official directory discovery. **Never modifies `config.json`**, preserves hand-written `.agents/` configs, and syncs live with Antigravity light/dark themes.

---

## Features

- **Zero Context Overhead**: Exposes only 1 entrypoint tool (`open_loadout`) for the left sidebar and right auxiliary pane `+` menu. All read/write tools declare `visibility: ["app"]` — completely hidden from the model.
- **Global Management**:
  - **MCP Servers**: Toggle between Global and Optional repository, visually add Stdio or Streamable HTTP servers, delete with confirmation, and mask sensitive env/header secrets (`Authorization`, tokens, API keys) by default.
  - **Skills**: Search, toggle global/optional, and delete with confirmation.
  - **Plugins**: Inspect bundled MCP / Skill / Rule counts to spot heavy plugins, and move them between global and optional libraries (`agy-loadout` itself is protected).
- **Per-Project Configuration**:
  - **Automatic Project Discovery**: Reads `~/.gemini/config/projects/*.json` to list all local Antigravity projects automatically (deduplicating paths and filtering virtual sidecars).
  - **3 Separate Sections**: Dedicated panels for **MCP Servers**, **Skills**, and **Plugins**.
  - **One-Click Per-Project Scoping**: For any currently global MCP / Skill / Plugin, click **"Only This Project"** or **"Move to Optional"** without touching any other repository.
  - **Non-Destructive Merge**: Updates only the optional-library entry in `.agents/plugins.json` and `.agents/skills.json`, keeping your `inherits` and custom `entries` intact.
  - **Native `.agents/` Support**: Inspects native `.agents/plugins/` and `.agents/skills/`, with support for adding/deleting project-exclusive MCP servers and deleting project-native skills.
- **11 Languages + RTL Support**: Built-in support for Simplified Chinese, Traditional Chinese, English, Japanese, Korean, Spanish, Portuguese, French, German, Russian, and Arabic (with full `dir="rtl"` layout), auto-syncing with Antigravity's host locale.
- **Update Checking & Auto-Update**: Built-in GitHub Releases version check (with 6-hour caching), header version pill, release notes preview, one-click in-app update, and configurable auto-check / auto-update switches.
- **Safe File Operations**: Atomic JSON writes and automatic one-time `.agy-loadout.bak` backup before mutating `~/.gemini/config/mcp_config.json`.

---

## How It Works

In Antigravity, global customizations always apply to all projects and cannot be excluded by project-level manifests. **AGY Loadout** introduces two local optional libraries:

| Scope | Location | Behavior |
| :--- | :--- | :--- |
| **Global** | `~/.gemini/config/mcp_config.json`<br>`~/.gemini/config/skills/`<br>`~/.gemini/config/plugins/` | Loaded in every project by default |
| **Optional Library** | `~/.gemini/optional-plugins/`<br>`~/.gemini/optional-skills/` | Not loaded globally; opt-in per project via `include_only` in `<project>/.agents/plugins.json` or `skills.json` |

---

## Installation & Uninstall

> Prerequisites: Antigravity and Node.js `>= 20`. One-line installers download prebuilt Release bundles by default — **no `git`, `npm install`, admin rights, or Windows Git Bash required**.

### Option 1: Ask your Antigravity Agent (Recommended)

Paste into Antigravity chat:

```text
Please install the AGY Loadout plugin by running: curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

### Option 2: One-Line Terminal Install

**macOS / Linux:**

```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell):**

```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

### Option 3: Build from Source

```bash
git clone https://github.com/hankexu/agy-loadout.git
cd agy-loadout
npm install
npm run install:plugin
```

Open **AGY Loadout** from the Antigravity **left sidebar** or the **right pane `+` menu** (if it doesn't appear immediately, refresh `agy-loadout_loadout` in MCP Servers settings or reload the window).

### Uninstall

**macOS / Linux:**

```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

**Windows (PowerShell):**

```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.ps1 | iex
```

> Uninstalling removes only `~/.gemini/config/plugins/agy-loadout/` and preserves your optional libraries and project `.agents/` files.

---

## Development

```bash
npm install
npm run typecheck
npm run build
npm test
npm run install:plugin
```

## License

[MIT](LICENSE)
