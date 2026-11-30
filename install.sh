#!/usr/bin/env bash
set -euo pipefail

REPO_SLUG="${AGY_LOADOUT_REPO_SLUG:-hankexu/agy-loadout}"
REPO_URL="${AGY_LOADOUT_REPO:-https://github.com/${REPO_SLUG}.git}"
REF="${AGY_LOADOUT_REF:-main}"
INSTALL_DIR="${AGY_LOADOUT_INSTALL_DIR:-${HOME}/.gemini/config/plugins/agy-loadout}"
RELEASE_URL="https://github.com/${REPO_SLUG}/releases/latest/download/agy-loadout.tar.gz"

echo "==> Installing AGY Loadout to ${INSTALL_DIR}"

TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

refresh_mcp() {
  if [ -n "${ANTIGRAVITY_CSRF_TOKEN:-}" ]; then
    LS_ADDR="${ANTIGRAVITY_LS_ADDRESS:-localhost:5387}"
    curl -sf -X POST "http://${LS_ADDR}/exa.language_server_pb.LanguageServerService/RefreshMcpServers" \
      -H "Content-Type: application/json" \
      -H "x-codeium-csrf-token: ${ANTIGRAVITY_CSRF_TOKEN}" \
      -d '{"serverName": "agy-loadout_loadout"}' >/dev/null 2>&1 || true
  fi
}

install_from_release() {
  if ! command -v curl >/dev/null 2>&1 || ! command -v tar >/dev/null 2>&1; then
    return 1
  fi
  echo "==> Downloading prebuilt release bundle..."
  if ! curl -fsSL "${RELEASE_URL}" -o "${TMP_DIR}/agy-loadout.tar.gz"; then
    return 1
  fi
  mkdir -p "${INSTALL_DIR}"
  tar -xzf "${TMP_DIR}/agy-loadout.tar.gz" -C "${INSTALL_DIR}"
  chmod +x "${INSTALL_DIR}/bin/start.sh" 2>/dev/null || true
  return 0
}

install_from_source() {
  echo "==> Falling back to building from source..."
  if ! command -v git >/dev/null 2>&1; then
    echo "Error: git is required for source installation." >&2
    exit 1
  fi
  if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
    echo "Error: Node.js (>= 20) and npm are required for source installation." >&2
    exit 1
  fi
  git clone --depth 1 --branch "${REF}" "${REPO_URL}" "${TMP_DIR}/agy-loadout"
  cd "${TMP_DIR}/agy-loadout"
  npm install --no-audit --no-fund
  AGY_LOADOUT_INSTALL_DIR="${INSTALL_DIR}" npm run install:plugin
}

if [ "${AGY_LOADOUT_FROM_SOURCE:-0}" != "1" ] && install_from_release; then
  echo "==> Installed prebuilt bundle."
else
  install_from_source
fi

refresh_mcp
echo "==> Done! Open AGY Loadout from the Antigravity left sidebar or the right pane '+' menu."
