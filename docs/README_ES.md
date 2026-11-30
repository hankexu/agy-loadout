<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Plugin nativo MCP App para Antigravity: gestión global y por proyecto de MCP / Skills / Plugins</strong></p>
  <p><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <a href="README_KO.md">한국어</a> | <strong>Español</strong> | <a href="README_PT.md">Português</a> | <a href="README_FR.md">Français</a> | <a href="README_DE.md">Deutsch</a> | <a href="README_RU.md">Русский</a> | <a href="README_AR.md">العربية</a></p>
</div>

> Construido con el protocolo nativo MCP App (`@modelcontextprotocol/ext-apps`). Nunca modifica `config.json` y fusiona de forma no destructiva tus archivos `.agents/`.

## Características

- **Cero consumo de contexto**: Solo expone 1 herramienta de entrada (`open_loadout`); todas las herramientas internas usan `visibility: ["app"]`.
- **Gestión global**: Alterna MCP Servers (Stdio / Streamable HTTP, enmascarado de secretos, eliminación confirmada), Skills y Plugins entre global y biblioteca opcional.
- **Configuración por proyecto**: Detecta automáticamente todos los proyectos de `~/.gemini/config/projects/*.json`, separados en 3 paneles (**MCP Servers / Skills / Plugins**), con conversión en un clic «Solo este proyecto».
- **11 idiomas + soporte RTL**: Sincronizado con el idioma de Antigravity.

## Instalación y desinstalación

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

**Desinstalar:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
