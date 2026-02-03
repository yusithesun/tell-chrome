#!/usr/bin/env bash
set -euo pipefail

HOST_NAME="tell.whisper"
OS="$(uname -s)"
TARGETS=()

if [[ "${OS}" == "Darwin" ]]; then
  TARGETS+=("$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts/${HOST_NAME}.json")
  TARGETS+=("$HOME/Library/Application Support/Chromium/NativeMessagingHosts/${HOST_NAME}.json")
else
  TARGETS+=("$HOME/.config/google-chrome/NativeMessagingHosts/${HOST_NAME}.json")
  TARGETS+=("$HOME/.config/chromium/NativeMessagingHosts/${HOST_NAME}.json")
fi

for f in "${TARGETS[@]}"; do
  if [[ -f "$f" ]]; then
    rm -f "$f"
    echo "Removed: $f"
  else
    echo "Not found: $f"
  fi
done
