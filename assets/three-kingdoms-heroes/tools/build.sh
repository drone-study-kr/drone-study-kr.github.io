#!/bin/sh
# 전체 다시 만들기.  필요: python3(numpy scipy scikit-image trimesh embreex fast-simplification pillow), node(three esbuild @gltf-transform/* meshoptimizer)
# WORK 에 node_modules 가 있어야 한다.  예) WORK=/tmp/tkh sh tools/build.sh [js]
set -e; P=$(cd "$(dirname "$0")/.." && pwd); WORK=${WORK:?WORK 를 정하세요}; RAW=${HEROES_OUT:-/tmp/heroes-raw}; export HEROES_OUT=$RAW
if [ "$1" != js ]; then python3 "$P/tools/detail.py" "$P/textures/detail.webp"; (cd "$P/tools" && python3 build.py && python3 build_horse.py && python3 scenery.py && python3 make_data.py); cp "$P/tools/pack.mjs" "$WORK/"; (cd "$WORK" && node pack.mjs "$RAW" "$P/models"); fi
WORK=$(cd "$WORK" && pwd) node "$P/tools/bundle.mjs"
