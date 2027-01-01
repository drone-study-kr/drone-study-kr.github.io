#!/bin/sh
# War Engine 묶기: npm i three@0.188.0 three-mesh-bvh esbuild 를 한 폴더에서 sh assets/war-engine/build.sh
cd "$(dirname "$0")" && printf '%s\n' "$(head -1 war-engine.js)" > /tmp/we-head.txt && npx esbuild src/engine.js --bundle --minify --format=iife --legal-comments=none --outfile=/tmp/we.js && cat /tmp/we-head.txt /tmp/we.js > war-engine.js && ls -l war-engine.js
