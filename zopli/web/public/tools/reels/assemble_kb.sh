#!/bin/bash
# assemble_kb.sh <image_path> <frame_png_url> <out.mp4>
# No-AI version: a slow push-in on the real product photo inside the Zopli frame.
# Use it when an AI clip changes the product, or for items shown on a person.
set -euo pipefail
tmp=$(mktemp -d)
curl -sfL -o "$tmp/frame.png" "$2" </dev/null
convert "$1" -resize 1872x2080^ -gravity center -extent 1872x2080 "$tmp/img.png"
ffmpeg -nostdin -v error -y -f lavfi -t 6 -i color=white:s=1080x1920:r=30 -loop 1 -t 6 -i "$tmp/img.png" -loop 1 -t 6 -i "$tmp/frame.png" -f lavfi -t 6 -i anullsrc=r=44100:cl=stereo \
  -filter_complex "[1:v]zoompan=z='1+0.10*on/180':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=936x1040:fps=30,setsar=1,trim=0:6,setpts=PTS-STARTPTS[v];[0:v][v]overlay=72:650:shortest=1[b];[2:v]format=rgba,fps=30[f];[b][f]overlay=0:0:shortest=1,format=yuv420p[out]" \
  -map "[out]" -map 3:a -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$3"
rm -rf "$tmp"
