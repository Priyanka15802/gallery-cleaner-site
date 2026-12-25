#!/usr/bin/env bash
# Draws public/share-en.jpg and public/share-hi.jpg from share.html: the picture that
# appears when someone sends a link to the website. Needs Google Chrome and ImageMagick.
# Run it again after a new name, icon or tagline.
set -euo pipefail
cd "$(dirname "$0")"
for lang in en hi; do
  google-chrome --headless=new --no-sandbox --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1200,900 --virtual-time-budget=4000 \
    --screenshot="/tmp/share-$lang.png" "file://$PWD/share.html#$lang" 2>/dev/null
  convert "/tmp/share-$lang.png" -crop 1200x630+0+0 +repage -strip -quality 88 "../public/share-$lang.jpg"
done
