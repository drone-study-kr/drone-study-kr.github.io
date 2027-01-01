#!/bin/sh
# 공장 엔진 묶기 (개발자용). npm i three@0.188.0 esbuild 를 한 폴더에서:  NM=그_폴더/node_modules sh tools/scene-factory/engine/build.sh
cd "$(dirname "$0")" && { [ -n "$NM" ] || NM="$PWD/node_modules"; } && NODE_PATH="$NM" "$NM/.bin/esbuild" src/player.js --bundle --minify --format=iife --charset=utf8 --legal-comments=none --outfile=factory.js && ls -l factory.js
