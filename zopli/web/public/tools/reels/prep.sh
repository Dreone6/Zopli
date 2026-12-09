#!/bin/bash
# prep.sh <product_image_url> <out.jpg>
# Trims the product photo, adds a margin and pads it to the 9:10 reel window
# with the photo's own corner color. Used as the start frame for AI motion.
set -euo pipefail
tmp=$(mktemp -d)
curl -sfL -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36" \
  -H "Accept: image/jpeg,image/png;q=0.9,*/*;q=0.1" -o "$tmp/src" "$1" </dev/null
bg=$(convert "$tmp/src[0]" -format '%[pixel:p{3,3}]' info:)
convert "$tmp/src[0]" -auto-orient -colorspace sRGB -fuzz 6% -trim +repage "$tmp/trim.png"
read -r W H < <(identify -format '%w %h' "$tmp/trim.png")
read -r EW EH < <(python3 -c "w,h=round($W*1.24),round($H*1.24);print(max(w,round(h*0.9)),max(h,round(w/0.9)))")
convert "$tmp/trim.png" -background "$bg" -gravity center -extent "${EW}x${EH}" -resize "1440x1600>" -quality 92 "$2"
rm -rf "$tmp"
