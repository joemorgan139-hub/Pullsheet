#!/bin/bash
# Build the page from src/ and run every kept test. Usage: bash tests/run_all.sh [out.html]
set -e
cd "$(dirname "$0")/.."
OUT=${1:-/tmp/pullsheet-test.html}
python3 build.py src "$OUT"
node tests/test_psce.js
for t in t14i t14l_ce ttrace tdirect tce1 tcad tstage3 tstage4 tstage5 tstage6 tdraft tdraft2 tifc tflex txhair tidb tbeta09 tland tpiece tplan tbim tko tkodrag tstrut tfit thand tkocon tland2 tbend t9n t9o t9p t9q t9q2 t9r tscan t9t tfloor tscan2 tsym tplug tbrand tocr tunder txhair2 tperf tcorner tpull tipad tfloorwork tceil tangle tvec; do echo "== $t"; node tests/$t.mjs "$OUT" | grep -E "^FAIL|pass" | tail -3; done
