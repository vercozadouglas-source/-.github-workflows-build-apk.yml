#!/usr/bin/env bash
# Regressão no navegador (Playwright + Chromium headless, GPU por software). Não substitui teste no celular.
# Uso: tests/e2e/run.sh  (da raiz do projeto). Capturas de tela vão para tests/e2e/out/ (fora do git).
set -u
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/tests/e2e/out"; mkdir -p "$OUT"; cd "$OUT"
fail=0
run() { local name="$*"; local log; log=$(timeout 600 node "$ROOT/tests/e2e/$1.cjs" "$ROOT" 860 400 "${@:2}" 2>&1); local code=$?
  local last; last=$(echo "$log" | grep -iE "erros|errors" | tail -1)
  if [ $code -ne 0 ] || ! echo "$last" | grep -qE "erros: (nenhum|0 \[\])"; then echo "FALHOU  $name  ${last:-(sem resumo, código $code)}"; fail=1; echo "$log" > "$OUT/$1${2:-}.log"
  else echo "ok      $name  $(echo "$log" | grep -E "FPS|heap" | tail -1 | cut -c1-110)"; fi; }
run flow; run npcflow; run missionflow A; run missionflow B; run savetest; run ratetest; run ctxtest
run regiontest; run sttest; run stloop; run st103 A; run st103 B; run st104; run daylight
exit $fail
