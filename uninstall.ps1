$ErrorActionPreference = "Stop"

$InstallDir = if ($env:AGY_LOADOUT_INSTALL_DIR) { $env:AGY_LOADOUT_INSTALL_DIR } else { Join-Path $HOME ".gemini\config\plugins\agy-loadout" }

if (Test-Path $InstallDir) {
  Remove-Item -Recurse -Force $InstallDir
  Write-Host "==> Removed $InstallDir"
} else {
  Write-Host "==> $InstallDir not found (already uninstalled)."
}

Write-Host "==> Note: Your optional repositories (~/.gemini/optional-plugins, ~/.gemini/optional-skills) and project .agents/ files were preserved."
