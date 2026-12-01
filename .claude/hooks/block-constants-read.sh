#!/usr/bin/env bash
# PreToolUse (Read): bloquea la lectura de cualquier archivo llamado CONSTANTS.js
set -euo pipefail

ruta=$(jq -r '.tool_input.file_path // empty')

nombre=$(basename -- "$ruta" | tr '[:upper:]' '[:lower:]')

if [[ "$nombre" == "constants.js" ]]; then
  echo "Bloqueado: la lectura de CONSTANTS.js no está permitida." >&2
  exit 2
fi

exit 0
