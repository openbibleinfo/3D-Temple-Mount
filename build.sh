#!/usr/bin/env bash
# Concatenate src/ into index.html, a page that opens straight from disk. Its
# stones, hills and light are in data/, which util/web/build.sh makes; the tag
# there goes into the page so that the two are never mismatched.
#   build.sh [OUTPUT]
set -euo pipefail
cd "$(dirname "$0")"

SRC=src
OUT=${1:-index.html}
JS="$SRC/10-math.js $SRC/40-data.js $SRC/61-store.js $SRC/62-surfaces.js \
    $SRC/63-country.js $SRC/64-site.js $SRC/65-life.js $SRC/66-stage.js $SRC/70-app.js"

emit_body() {
  cat "$SRC/01-shell.html"
  echo
  echo '<script>'
  echo "const DATA = { tag: '$(cat data/tag)', $(for k in head sky land far near; do printf '%s: %d, ' $k "$(ls data/$k-*.js | wc -l)"; done)};"
  for f in $JS; do
    echo "/* ================= $(basename "$f") ================= */"
    cat "$f"
    echo
  done
  echo '</script>'
}

{
  echo '<!doctype html>'
  echo '<html lang="en"><head><meta charset="utf-8">'
  echo '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">'
  echo '<meta name="description" content="An interactive 3-D reconstruction of Herod'"'"'s Temple Mount in Jerusalem as it stood about AD 30, built from Mishnah Middot, Josephus, and the Temple Mount excavations.">'
  echo '<meta name="color-scheme" content="light dark">'
  echo '</head><body>'
  emit_body
  echo '</body></html>'
} > "$OUT"

for f in $JS; do node --check "$f"; done
echo "ok:"
wc -c "$OUT" | sed 's/^/  /'
