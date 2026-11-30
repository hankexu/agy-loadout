#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="${AGY_LOADOUT_INSTALL_DIR:-${HOME}/.gemini/config/plugins/agy-loadout}"

if [ -d "${INSTALL_DIR}" ]; then
  rm -rf "${INSTALL_DIR}"
  echo "==> Removed ${INSTALL_DIR}"
else
  echo "==> ${INSTALL_DIR} not found (already uninstalled)."
fi

echo "==> Note: Your optional repositories (~/.gemini/optional-plugins, ~/.gemini/optional-skills) and project .agents/ files were preserved."
