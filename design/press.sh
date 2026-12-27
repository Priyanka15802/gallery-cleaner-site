#!/usr/bin/env bash
# Makes public/press/: the pictures on press.html and the zip to download.
# Usage: bash design/press.sh ../gallery-cleaner [folder with the films]
# Needs ImageMagick, zip and, for the films, ffmpeg. Run it again after a new name, icon
# or changed screen, once `bash store/make.sh` has run in the gallery-cleaner repository.
# Without a folder of films (made by its store/film.sh), the films stay as they are.
set -euo pipefail
app="$(cd "${1:?the gallery-cleaner folder is missing}" && pwd)"
films="${2:+$(cd "$2" && pwd)}"
cd "$(dirname "$0")/.."
out="$PWD/public/press"
mkdir -p "$out"

for lang in en hi; do
  [ "$lang" = en ] && name=english || name=hindi
  for picture in 1_shelves 3_why 5_confirm; do
    convert "$app/store/ready/google_play/$name/$picture.png" -resize 540x -strip -quality 86 \
      "$out/${picture#*_}-$lang.jpg"
  done
done

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
pack="$work/tidymento-press"
mkdir -p "$pack"
cp "$app/brand/icons/icon_1024.png" "$pack/icon.png"
for name in english hindi; do
  mkdir -p "$pack/android-$name" "$pack/iphone-$name"
  cp "$app/store/ready/google_play/$name/"[1-6]_*.png "$pack/android-$name/"
  cp "$app/store/ready/app_store/$name/iphone_large/"[1-6]_*.png "$pack/iphone-$name/"
done
cp design/press-read-me.txt "$pack/read-me.txt"
rm -f "$out/tidymento-press.zip"
(cd "$work" && zip -qrX "$out/tidymento-press.zip" tidymento-press)

if [ -n "$films" ]; then
  cp "$films/tidymento_youtube_english.mp4" "$out/tidymento-film-wide.mp4"
  cp "$films/tidymento_chat_english.mp4" "$out/tidymento-film-upright.mp4"
  ffmpeg -v error -y -ss 8.5 -i "$out/tidymento-film-wide.mp4" -frames:v 1 -vf scale=960:-2 -q:v 4 "$out/film.jpg"
fi
ls -l "$out"
