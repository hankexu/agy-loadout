$ErrorActionPreference = "Stop"

$RepoUrl = if ($env:AGY_LOADOUT_REPO) { $env:AGY_LOADOUT_REPO } else { "https://github.com/hankexu/agy-loadout.git" }
$Ref = if ($env:AGY_LOADOUT_REF) { $env:AGY_LOADOUT_REF } else { "main" }
$InstallDir = if ($env:AGY_LOADOUT_INSTALL_DIR) { $env:AGY_LOADOUT_INSTALL_DIR } else { Join-Path $HOME ".gemini\config\plugins\agy-loadout" }

Write-Host "==> Installing AGY Loadout to $InstallDir"

$TmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("agy-loadout-" + [System.Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $TmpDir | Out-Null

try {
  git clone --depth 1 --branch $Ref $RepoUrl (Join-Path $TmpDir "agy-loadout")
  Push-Location (Join-Path $TmpDir "agy-loadout")
  npm install --no-audit --no-fund
  $env:AGY_LOADOUT_INSTALL_DIR = $InstallDir
  npm run install:plugin
  Pop-Location
  Write-Host "==> Done! Open AGY Loadout from the Antigravity left sidebar or the right pane '+' menu."
} finally {
  Remove-Item -Recurse -Force $TmpDir -ErrorAction SilentlyContinue
}
