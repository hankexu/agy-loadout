<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Plugin nativo MCP App para Antigravity: gerenciamento global e por projeto de MCP / Skills / Plugins</strong></p>
  <p><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <a href="README_KO.md">한국어</a> | <a href="README_ES.md">Español</a> | <strong>Português</strong> | <a href="README_FR.md">Français</a> | <a href="README_DE.md">Deutsch</a> | <a href="README_RU.md">Русский</a> | <a href="README_AR.md">العربية</a></p>
</div>

> Construído sobre o protocolo nativo MCP App (`@modelcontextprotocol/ext-apps`). Nunca modifica `config.json` e preserva suas configurações manuais em `.agents/`.

## Recursos

- **Zero custo de contexto**: Expõe apenas 1 ferramenta de entrada (`open_loadout`); todas as operações internas usam `visibility: ["app"]`.
- **Gerenciamento global**: Alterne MCP Servers (Stdio / Streamable HTTP, mascaramento de segredos, exclusão com confirmação), Skills e Plugins entre global e biblioteca opcional.
- **Configuração por projeto**: Descobre automaticamente todos os projetos em `~/.gemini/config/projects/*.json` em 3 seções (**MCP Servers / Skills / Plugins**), com ação rápida «Só neste projeto».
- **11 idiomas + suporte RTL**: Sincronização automática com o idioma do Antigravity.

## Instalação e desinstalação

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
