<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Plugin MCP App natif pour Antigravity : gestion globale et par projet des MCP / Skills / Plugins</strong></p>
  <p><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <a href="README_KO.md">한국어</a> | <a href="README_ES.md">Español</a> | <a href="README_PT.md">Português</a> | <strong>Français</strong> | <a href="README_DE.md">Deutsch</a> | <a href="README_RU.md">Русский</a> | <a href="README_AR.md">العربية</a></p>
</div>

> Basé sur le protocole natif MCP App (`@modelcontextprotocol/ext-apps`). Ne modifie jamais `config.json` et fusionne sans perte vos fichiers `.agents/`.

## Fonctionnalités

- **Zéro surcharge de contexte** : Un seul outil d'entrée (`open_loadout`) visible par le modèle ; tous les outils internes utilisent `visibility: ["app"]`.
- **Gestion globale** : Basculez MCP Servers (Stdio / Streamable HTTP, masquage des secrets, suppression confirmée), Skills et Plugins entre global et optionnel.
- **Configuration par projet** : Détection automatique des projets depuis `~/.gemini/config/projects/*.json`, 3 sections distinctes (**MCP Servers / Skills / Plugins**) et bouton en un clic « Ce projet uniquement ».
- **11 langues + support RTL** : Détection automatique de la langue Antigravity.

## Installation et désinstallation

**macOS / Linux :**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell) :**
```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

**Désinstallation :**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
