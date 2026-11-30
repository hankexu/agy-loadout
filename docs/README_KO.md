<div align="center">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>Antigravity 네이티브 MCP App 플러그인: 전역 및 프로젝트별 MCP / Skill / Plugin 관리</strong></p>
  <p><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <strong>한국어</strong> | <a href="README_ES.md">Español</a> | <a href="README_PT.md">Português</a> | <a href="README_FR.md">Français</a> | <a href="README_DE.md">Deutsch</a> | <a href="README_RU.md">Русский</a> | <a href="README_AR.md">العربية</a></p>
</div>

> Antigravity 네이티브 MCP App 프로토콜(`@modelcontextprotocol/ext-apps`) 기반으로 제작되었습니다. `config.json`을 수정하지 않으며 기존 `.agents/` 설정을 안전하게 보존합니다.

## 주요 기능

- **컨텍스트 오버헤드 제로**: 왼쪽 사이드바와 오른쪽 보조 패널 `+` 메뉴용 진입 도구 `open_loadout` 1개만 노출하며, 모든 읽기/쓰기 도구는 `visibility: ["app"]`로 모델에 숨겨집니다.
- **전역 관리**: MCP Servers(Stdio / Streamable HTTP 추가, 민감 키 마스킹, 삭제 확인), Skills(전역/선택 보관소 이동 및 삭제), Plugins(포함된 MCP / Skill / Rule 개수 표시 및 이동).
- **프로젝트 설정**: `~/.gemini/config/projects/*.json`에서 모든 로컬 프로젝트를 자동 감지. **MCP Servers / Skills / Plugins** 3개 섹션으로 나누어 원클릭 "이 프로젝트만 사용" 전환 및 `.agents/plugins.json`·`skills.json` 비파괴 병합을 지원합니다.
- **11개 언어 + RTL 지원**: 호스트 언어를 자동 감지하고 설정을 영구 저장합니다.

## 설치 및 제거

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

**소스 빌드:**
```bash
git clone https://github.com/hankexu/agy-loadout.git
cd agy-loadout && npm install && npm run install:plugin
```

**제거:**
```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
