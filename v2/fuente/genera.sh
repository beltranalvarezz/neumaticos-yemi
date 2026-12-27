#!/bin/sh
# Genera assets/js/rueda.js a partir de rueda.js. Necesita three y esbuild:
#   npm i three@0.160 esbuild    (en cualquier carpeta) y pasar esa carpeta como primer argumento
M="$1/node_modules"; D="$(cd "$(dirname "$0")" && pwd)"
NODE_PATH="$M" node "$M/esbuild/bin/esbuild" "$D/rueda.js" --bundle --minify --format=esm --target=es2020 --legal-comments=eof --outfile="$D/../assets/js/rueda.js"
