#!/usr/bin/env bash
set -euo pipefail

REPO_URL="${AGY_LOADOUT_REPO:-https://github.com/hankexu/agy-loadout.git}"
REF="${AGY_LOADOUT_REF:-main}"
INSTALL_DIR="${AGY_LOADOUT_INSTALL_DIR:-${HOME}/.gemini/config/plugins/agy-loadout}"

echo "==> Installing AGY Loadout to ${INSTALL_DIR}"

if ! command -v git >/dev/null 2>&1; then
  echo "Error: git is required." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Error: Node.js (>= 20) and npm are required." >&2
  exit 1
fi

TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

git clone --depth 1 --branch "${REF}" "${REPO_URL}" "${TMP_DIR}/agy-loadout"
cd "${TMP_DIR}/agy-loadout"

npm install --no-audit --no-fund
AGY_LOADOUT_INSTALL_DIR="${INSTALL_DIR}" npm run install:plugin

if [ -n "${ANTIGRAVITY_CSRF_TOKEN:-}" ]; then
  LS_ADDR="${ANTIGRAVITY_LS_ADDRESS:-localhost:5387}"
  curl -sf -X POST "http://${LS_ADDR}/exa.language_server_pb.LanguageServerService/RefreshMcpServers" \
    -H "Content-Type: application/json" \
    -H "x-codeium-csrf-token: ${ANTIGRAVITY_CSRF_TOKEN}" \
    -d '{"serverName": "agy-loadout_loadout"}' >/dev/null 2>&1 || true
fi

echo "==> Done! Open AGY Loadout from the Antigravity left sidebar or the right pane '+' menu."
