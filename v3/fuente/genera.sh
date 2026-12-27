#!/bin/sh
# Genera assets/js/taller.js a partir de taller.js, coche.js y rueda.js. Necesita three y esbuild:
#   npm i three@0.160 esbuild    (en cualquier carpeta) y pasar esa carpeta como primer argumento
M="$1/node_modules"; D="$(cd "$(dirname "$0")" && pwd)"
NODE_PATH="$M" node "$M/esbuild/bin/esbuild" "$D/taller.js" --bundle --minify --format=esm --target=es2020 --legal-comments=eof --outfile="$D/../assets/js/taller.js"
