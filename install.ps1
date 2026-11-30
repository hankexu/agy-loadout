$ErrorActionPreference = "Stop"

$RepoSlug = if ($env:AGY_LOADOUT_REPO_SLUG) { $env:AGY_LOADOUT_REPO_SLUG } else { "hankexu/agy-loadout" }
$RepoUrl = if ($env:AGY_LOADOUT_REPO) { $env:AGY_LOADOUT_REPO } else { "https://github.com/$RepoSlug.git" }
$Ref = if ($env:AGY_LOADOUT_REF) { $env:AGY_LOADOUT_REF } else { "main" }
$InstallDir = if ($env:AGY_LOADOUT_INSTALL_DIR) { $env:AGY_LOADOUT_INSTALL_DIR } else { Join-Path $HOME ".gemini\config\plugins\agy-loadout" }
$ReleaseUrl = "https://github.com/$RepoSlug/releases/latest/download/agy-loadout.zip"

Write-Host "==> Installing AGY Loadout to $InstallDir"

$TmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("agy-loadout-" + [System.Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $TmpDir | Out-Null

try {
  $Installed = $false
  if ($env:AGY_LOADOUT_FROM_SOURCE -ne "1") {
    try {
      Write-Host "==> Downloading prebuilt Windows release bundle..."
      $ZipPath = Join-Path $TmpDir "agy-loadout.zip"
      Invoke-WebRequest -Uri $ReleaseUrl -OutFile $ZipPath -UseBasicParsing
      New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
      Expand-Archive -Path $ZipPath -DestinationPath $InstallDir -Force
      $Installed = $true
      Write-Host "==> Installed prebuilt bundle."
    } catch {
      Write-Host "==> Prebuilt download failed, falling back to building from source..."
    }
  }

  if (-not $Installed) {
    git clone --depth 1 --branch $Ref $RepoUrl (Join-Path $TmpDir "agy-loadout")
    Push-Location (Join-Path $TmpDir "agy-loadout")
    npm install --no-audit --no-fund
    $env:AGY_LOADOUT_INSTALL_DIR = $InstallDir
    npm run install:plugin
    Pop-Location
  }

  Write-Host "==> Done! Open AGY Loadout from the Antigravity left sidebar or the right pane '+' menu."
} finally {
  Remove-Item -Recurse -Force $TmpDir -ErrorAction SilentlyContinue
}
