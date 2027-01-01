#!/bin/sh
set -eu
cd "$(dirname "$0")"
npx --no-install esbuild reel.js --bundle --minify --format=iife --legal-comments=none --banner:js='/*! Usan Note · Normandy · Three.js r188 MIT © 2010-2026 three.js authors · ../usan-world/vendor/three-r188/LICENSE · Natural Earth */' --outfile=../normandy-demo.js
