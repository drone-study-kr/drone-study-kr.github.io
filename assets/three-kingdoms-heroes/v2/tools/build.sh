#!/bin/sh
# 개선판 다시 만들기.  WORK=<node_modules 가 있는 곳> sh v2/tools/build.sh [js|pack]     (js 화면 코드만, pack 이미 만든 모형 압축만)
set -e; P=$(cd "$(dirname "$0")/.." && pwd); WORK=${WORK:?WORK 를 정하세요}; RAW=${HEROES_OUT:-/tmp/heroes-v2}; export HEROES_OUT=$RAW
if [ "$1" != js ]; then
  if [ "$1" != pack ]; then (cd "$P/tools" && python3 detail.py ../textures/detail.webp && python3 build.py && python3 build_horse.py && python3 scenery.py); fi
  cp "$P/../tools/pack.mjs" "$WORK/"; (cd "$WORK" && node pack.mjs "$RAW" "$P/models")
fi
rm -rf "$P/dist"; NODE_PATH="$WORK/node_modules" "$WORK/node_modules/.bin/esbuild" "$P/src/battle15.js" "$P/src/compare.js" --bundle --splitting --format=esm --minify --legal-comments=none --chunk-names=core-[hash] --outdir="$P/dist" --log-level=warning
cp "$WORK/node_modules/three/LICENSE" "$P/dist/LICENSE-three.txt"
