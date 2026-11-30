<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Нативный MCP App плагин для Antigravity: глобальное и попроектное управление MCP / Skills / Plugins</strong></p>
  <p><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <a href="README_KO.md">한국어</a> | <a href="README_ES.md">Español</a> | <a href="README_PT.md">Português</a> | <a href="README_FR.md">Français</a> | <a href="README_DE.md">Deutsch</a> | <strong>Русский</strong> | <a href="README_AR.md">العربية</a></p>
</div>

> Построен на официальном протоколе MCP App (`@modelcontextprotocol/ext-apps`). Не изменяет `config.json` и безопасно объединяет файлы `.agents/`.

## Возможности

- **Нулевые затраты контекста**: модели виден только 1 инструмент входа (`open_loadout`); все внутренние операции объявлены с `visibility: ["app"]`.
- **Глобальное управление**: переключение MCP-серверов (Stdio / Streamable HTTP, маскировка секретов, удаление с подтверждением), Skills и Plugins между глобальной и опциональной библиотеками.
- **Настройка проектов**: автоматическое обнаружение всех проектов из `~/.gemini/config/projects/*.json`, 3 отдельных раздела (**MCP Servers / Skills / Plugins**) и кнопка в один клик «Только этот проект».
- **11 языков + поддержка RTL**: автоматическая синхронизация с языком Antigravity.

## Установка и удаление

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

**Удаление:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
