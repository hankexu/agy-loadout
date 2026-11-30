#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

find_node() {
  if command -v node >/dev/null 2>&1; then
    command -v node
    return 0
  fi
  for candidate in /opt/homebrew/bin/node /usr/local/bin/node /usr/bin/node; do
    if [ -x "$candidate" ]; then
      echo "$candidate"
      return 0
    fi
  done
  if [ -d "${HOME}/.nvm/versions/node" ]; then
    local latest
    latest="$(ls -1d "${HOME}/.nvm/versions/node"/v*/bin/node 2>/dev/null | sort -V | tail -n 1 || true)"
    if [ -n "$latest" ] && [ -x "$latest" ]; then
      echo "$latest"
      return 0
    fi
  fi
  if [ -d "${HOME}/.volta/bin" ] && [ -x "${HOME}/.volta/bin/node" ]; then
    echo "${HOME}/.volta/bin/node"
    return 0
  fi
  if [ -d "${HOME}/.fnm" ]; then
    local fnm_node
    fnm_node="$(find "${HOME}/.fnm" -maxdepth 4 -name node -type f 2>/dev/null | head -n 1 || true)"
    if [ -n "$fnm_node" ] && [ -x "$fnm_node" ]; then
      echo "$fnm_node"
      return 0
    fi
  fi
  return 1
}

NODE_BIN="$(find_node || true)"
if [ -z "$NODE_BIN" ]; then
  echo "agy-loadout: unable to locate node binary" >&2
  exit 1
fi

exec "$NODE_BIN" "${PLUGIN_ROOT}/dist/server.mjs" "$@"
