<div align="center" dir="rtl">
  <img src="../plugin/assets/logo.svg" width="72" height="72" alt="AGY Loadout Logo" />
  <h1>AGY Loadout</h1>
  <p><strong>إضافة MCP App أصلية لـ Antigravity لإدارة MCP و Skills و Plugins على مستوى النظام والمشاريع</strong></p>
  <p dir="ltr"><a href="../README.md">简体中文</a> | <a href="README_ZH_TW.md">繁體中文</a> | <a href="../README_EN.md">English</a> | <a href="README_JA.md">日本語</a> | <a href="README_KO.md">한국어</a> | <a href="README_ES.md">Español</a> | <a href="README_PT.md">Português</a> | <a href="README_FR.md">Français</a> | <a href="README_DE.md">Deutsch</a> | <a href="README_RU.md">Русский</a> | <strong>العربية</strong></p>
</div>

<div dir="rtl">

> مبنية على بروتوكول MCP App الأصلي (`@modelcontextprotocol/ext-apps`). لا تعدّل `config.json` أبدًا وتدمج ملفات `.agents/` بأمان دون استبدال إعداداتك اليدوية.

## المميزات الرئيسية

- **استهلاك صفري لسياق المحادثة**: يتم عرض أداة دخول واحدة فقط (`open_loadout`) للنموذج، بينما تعمل جميع أدوات القراءة والكتابة بخاصية `visibility: ["app"]`.
- **الإدارة العامة**: تبديل خوادم MCP (مع دعم Stdio و Streamable HTTP وإخفاء القيم الحساسة والحذف المؤكّد)، و Skills، والإضافات بين العام والمكتبة الاختيارية.
- **إعدادات المشاريع**: اكتشاف تلقائي لجميع المشاريع من `~/.gemini/config/projects/*.json`، مع 3 أقسام منفصلة (**MCP Servers / Skills / Plugins**) وزر «لهذا المشروع فقط» بنقرة واحدة.
- **11 لغة + دعم كامل للاتجاه RTL**: مزامنة تلقائية مع لغة Antigravity وحفظ التفضيل.

## التثبيت وإزالة التثبيت

**macOS / Linux:**

</div>

```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.sh | bash
```

<div dir="rtl">

**Windows (PowerShell):**

</div>

```powershell
irm https://raw.githubusercontent.com/hankexu/agy-loadout/main/install.ps1 | iex
```

<div dir="rtl">

**إزالة التثبيت:**

</div>

```bash
curl -fsSL https://raw.githubusercontent.com/hankexu/agy-loadout/main/uninstall.sh | bash
```

## License

[MIT](../LICENSE)
