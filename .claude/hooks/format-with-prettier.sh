#!/usr/bin/env bash
# PostToolUse (Edit|Write): formatea con prettier el archivo modificado por el agente
set -euo pipefail

ruta=$(jq -r '.tool_input.file_path // empty')

[[ -n "$ruta" && -f "$ruta" ]] || exit 0

case "$ruta" in
  *.js|*.json|*.md|*.css|*.html|*.ts) ;;
  *) exit 0 ;;
esac

cd "${CLAUDE_PROJECT_DIR:-.}"
npx --no-install prettier --write "$ruta" >/dev/null 2>&1 || echo "prettier no pudo formatear $ruta" >&2
exit 0
