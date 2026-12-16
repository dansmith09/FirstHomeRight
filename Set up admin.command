#!/bin/zsh
cd "${0:A:h}" || exit
export PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
node server.mjs admin
