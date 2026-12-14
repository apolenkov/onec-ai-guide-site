#!/bin/sh
# Usage: sh courses/ai-sdlc/slides/build.sh <deck folder name>. Builds deck.pdf and slide-NN.png from its index.html.
# Needs Google Chrome and pdftoppm.
set -eu
DECK=${1:?deck folder name}
cd "$(dirname "$0")/$DECK"
if [ "$DECK" = "ai-in-1c-development" ]; then
  command -v qrencode >/dev/null 2>&1 || { echo "qrencode is required to build the QR code" >&2; exit 1; }
  qrencode -o qr-site.png 'https://apolenkov.github.io/onec-ai-guide/'
fi
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer --run-all-compositor-stages-before-draw \
  --user-data-dir="$(mktemp -d)" --virtual-time-budget=10000 --print-to-pdf="$PWD/deck.pdf" "file://$PWD/index.html" 2>/dev/null
pdftoppm -png -r 72 -scale-to-x 1600 -scale-to-y 900 deck.pdf slide
for f in slide-*.png; do n=${f#slide-}; n=${n%.png}; [ ${#n} -lt 2 ] && mv "$f" "slide-0$n.png" || true; done
echo "pages: $(pdfinfo deck.pdf | awk '/^Pages/{print $2}')"
