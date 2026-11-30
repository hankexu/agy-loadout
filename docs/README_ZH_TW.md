<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Antigravity 原生 MCP App 外掛：零上下文開銷管理全域與專案層級 MCP / Skill / Plugin</strong></p>
  <p><a href="../README.md">简体中文</a> | <strong>繁體中文</strong> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <a href="README_KO.md">한국어</a> | <a href="README_ES.md">Español</a> | <a href="README_PT.md">Português</a> | <a href="README_FR.md">Français</a> | <a href="README_DE.md">Deutsch</a> | <a href="README_RU.md">Русский</a> | <a href="README_AR.md">العربية</a></p>
</div>

> 基於 Antigravity 原生 MCP App 協議（`@modelcontextprotocol/ext-apps`）與官方目錄探索機制建置，**不修改 `config.json`**，無損保留既有 `.agents/` 手寫設定，並即時同步淺色 / 深色主題。

## 主要功能

- **零上下文開銷**：僅向模型暴露 1 個入口工具 `open_loadout`（掛載左側邊欄與右側面板 `+` 選單）；所有讀寫工具均宣告 `visibility: ["app"]`。
- **全域管理**：管理全域與可選庫的 MCP Servers（支援 Stdio / Streamable HTTP 新增、敏感欄位遮罩、二次確認刪除）、Skills（啟停與刪除）與 Plugins（顯示內含 MCP / Skill / Rule 數量並一鍵切換）。
- **專案設定**：自動探索 `~/.gemini/config/projects/*.json` 中所有本機專案；右側依 **MCP Servers / Skills / Plugins** 分三板塊呈現，支援一鍵「僅本專案啟用 / 移至可選庫」，無損合併 `.agents/plugins.json` 與 `.agents/skills.json`。
- **11 種語言 + RTL 支援**：自動跟隨宿主語言並於 `${PLUGIN_DATA}/settings.json` 持久化。

## 安裝與移除

**macOS / Linux：**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell)：**
```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

**從原始碼安裝：**
```bash
git clone https://github.com/hankexu/agy-loadout.git
cd agy-loadout && npm install && npm run install:plugin
```

**移除：**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
