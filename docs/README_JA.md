<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Antigravity ネイティブ MCP App プラグイン：グローバル &amp; プロジェクト別 MCP / Skill / Plugin 管理</strong></p>
  <p><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <strong>日本語</strong> | <a href="README_KO.md">한국어</a> | <a href="README_ES.md">Español</a> | <a href="README_PT.md">Português</a> | <a href="README_FR.md">Français</a> | <a href="README_DE.md">Deutsch</a> | <a href="README_RU.md">Русский</a> | <a href="README_AR.md">العربية</a></p>
</div>

> Antigravity 公式 MCP App 仕様（`@modelcontextprotocol/ext-apps`）に準拠。`config.json` を書き換えず、既存の `.agents/` 設定を破壊せずに安全に管理できます。

## 主な機能

- **コンテキスト消費ゼロ**：モデルに公開するのは `open_loadout` の 1 ツールのみ。すべての読み書きツールは `visibility: ["app"]` で隠蔽されます。
- **グローバル管理**：MCP Servers（Stdio / Streamable HTTP 追加・機密値マスク・確認付き削除）、Skills（有効/無効切替・削除）、Plugins（内包 MCP / Skill / Rule 数の可視化とオプション庫移動）を一元管理。
- **プロジェクト設定**：`~/.gemini/config/projects/*.json` から全プロジェクトを自動検出。**MCP Servers / Skills / Plugins** の 3 セクションで、グローバル項目の「このプロジェクトのみ」ワンクリック切替や `.agents/plugins.json`・`skills.json` への安全なマージに対応。
- **11 言語対応 + RTL**：ホスト言語に自動追従し、設定を永続化。

## インストールとアンインストール

**macOS / Linux：**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell)：**
```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

**ソースからビルド：**
```bash
git clone https://github.com/hankexu/agy-loadout.git
cd agy-loadout && npm install && npm run install:plugin
```

**アンインストール：**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
