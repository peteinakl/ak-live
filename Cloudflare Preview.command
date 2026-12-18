#!/bin/zsh
cd "$(dirname "$0")" || exit 1
if [[ -x /opt/homebrew/opt/node@24/bin/node ]]; then
  export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
fi
echo 'Open http://127.0.0.1:8787/ and leave this window running.'
exec npm run dev:worker
