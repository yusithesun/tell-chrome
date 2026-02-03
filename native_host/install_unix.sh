#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <extension_id>" >&2
  exit 2
fi

EXT_ID="$1"
HOST_NAME="tell.whisper"
ORIGIN="chrome-extension://${EXT_ID}/"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WRAPPER_PATH="${SCRIPT_DIR}/tell-whisper-host.sh"

if [[ ! -f "${WRAPPER_PATH}" ]]; then
  echo "Missing wrapper: ${WRAPPER_PATH}" >&2
  exit 1
fi

chmod +x "${WRAPPER_PATH}" || true

MANIFEST_JSON="$(cat <<EOF
{
  "name": "${HOST_NAME}",
  "description": "Tell Local Whisper helper",
  "path": "${WRAPPER_PATH}",
  "type": "stdio",
  "allowed_origins": ["${ORIGIN}"]
}
EOF
)"

OS="$(uname -s)"
TARGETS=()

if [[ "${OS}" == "Darwin" ]]; then
  TARGETS+=("$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts")
  TARGETS+=("$HOME/Library/Application Support/Chromium/NativeMessagingHosts")
else
  TARGETS+=("$HOME/.config/google-chrome/NativeMessagingHosts")
  TARGETS+=("$HOME/.config/chromium/NativeMessagingHosts")
fi

for d in "${TARGETS[@]}"; do
  mkdir -p "$d"
  out="${d}/${HOST_NAME}.json"
  printf "%s\n" "${MANIFEST_JSON}" > "$out"
  echo "Wrote: $out"
done

echo "Installed native messaging host '${HOST_NAME}'."
echo "Allowed origin: ${ORIGIN}"
