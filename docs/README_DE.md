<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Natives Antigravity MCP-App-Plugin für globale &amp; projektbezogene MCP- / Skill- / Plugin-Verwaltung</strong></p>
  <p><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <a href="README_KO.md">한국어</a> | <a href="README_ES.md">Español</a> | <a href="README_PT.md">Português</a> | <a href="README_FR.md">Français</a> | <strong>Deutsch</strong> | <a href="README_RU.md">Русский</a> | <a href="README_AR.md">العربية</a></p>
</div>

> Entwickelt mit dem nativen MCP-App-Protokoll (`@modelcontextprotocol/ext-apps`). Ändert niemals `config.json` und führt `.agents/`-Dateien verlustfrei zusammen.

## Funktionen

- **Kein Kontext-Overhead**: Nur 1 Einstiegstool (`open_loadout`) ist für das Modell sichtbar; alle internen Tools nutzen `visibility: ["app"]`.
- **Globale Verwaltung**: MCP Servers (Stdio / Streamable HTTP, Geheimnis-Maskierung, bestätigtes Löschen), Skills und Plugins zwischen Global und Optional umschalten.
- **Projektkonfiguration**: Automatische Erkennung aller Projekte aus `~/.gemini/config/projects/*.json`, 3 getrennte Bereiche (**MCP Servers / Skills / Plugins**) und Ein-Klick-Option „Nur dieses Projekt“.
- **11 Sprachen + RTL**: Automatische Synchronisation mit der Antigravity-Sprache.

## Installation & Deinstallation

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

**Deinstallation:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
