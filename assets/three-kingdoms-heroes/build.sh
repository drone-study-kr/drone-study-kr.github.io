#!/bin/sh
# 다시 만들기.  WORK=<node_modules 가 있는 폴더> sh build.sh [js | pack | data]
#   인자 없이: 질감, 인물, 말, 배경, 압축, 자료, 화면 코드까지 모두.  js: 화면 코드만.  pack: 이미 만든 모형 압축만.  data: 글 자료만
# 필요: python3(numpy scipy scikit-image trimesh embreex fast-simplification pillow), node(three esbuild @gltf-transform/* meshoptimizer)
set -e; P=$(cd "$(dirname "$0")" && pwd); WORK=${WORK:?WORK 를 정하세요}; RAW=${HEROES_OUT:-/tmp/heroes}; export HEROES_OUT="$RAW" CAST="$P/cast"; T="$P/engine/tools"
if [ -z "$1" ]; then python3 "$T/detail.py" "$P/textures/detail.webp"; python3 "$T/build.py"; python3 "$T/build_horse.py"; python3 "$CAST/scenery.py"; fi
if [ -z "$1" ] || [ "$1" = pack ]; then cp "$T/pack.mjs" "$WORK/"; (cd "$WORK" && node pack.mjs "$RAW" "$P/models"); fi
if [ -z "$1" ] || [ "$1" = data ] || [ "$1" = pack ]; then python3 "$CAST/make_data.py"; python3 "$CAST/make_scene_data.py"; fi
rm -rf "$P/dist"; NODE_PATH="$WORK/node_modules" "$WORK/node_modules/.bin/esbuild" "$P/src/gallery.js" "$P/src/hulao.js" --bundle --splitting --format=esm --minify --legal-comments=none --chunk-names=core-[hash] --outdir="$P/dist" --log-level=warning
cp "$WORK/node_modules/three/LICENSE" "$P/dist/LICENSE-three.txt"
