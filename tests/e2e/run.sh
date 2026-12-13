#!/usr/bin/env bash
# Mantido por compatibilidade: a regressão agora é `npm run test:all` (grupos, progresso, relatório). Ver scripts/test-runner.mjs.
cd "$(dirname "$0")/../.." && exec node scripts/test-runner.mjs "$@"
