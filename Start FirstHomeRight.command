#!/bin/zsh
cd "${0:A:h}" || exit
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
echo 'Open http://127.0.0.1:4173 in your browser. Keep this window open.'
node server.mjs
