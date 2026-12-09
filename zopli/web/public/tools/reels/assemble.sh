#!/bin/bash
# assemble.sh <ai_clip_url> <frame_png_url> <out.mp4>
# Daily drop reel: the AI product clip plays inside the Zopli frame
# (/card/reel/<id>.png, window at x=72 y=650, 936x1040), price block above it.
set -euo pipefail
tmp=$(mktemp -d)
curl -sfL -o "$tmp/ai.mp4" "$1" </dev/null; curl -sfL -o "$tmp/frame.png" "$2" </dev/null
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$tmp/ai.mp4")
clip=$(python3 -c "print(round(min(float('$dur'), 10.0) - 0.05, 2))")
ffmpeg -nostdin -v error -y -f lavfi -t "$clip" -i color=white:s=1080x1920:r=30 -i "$tmp/ai.mp4" -loop 1 -t "$clip" -i "$tmp/frame.png" -f lavfi -t "$clip" -i anullsrc=r=44100:cl=stereo \
  -filter_complex "[1:v]fps=30,scale=936:1040:force_original_aspect_ratio=increase,crop=936:1040,setsar=1,trim=0:$clip,setpts=PTS-STARTPTS[v];[0:v][v]overlay=72:650:shortest=1[b];[2:v]format=rgba,fps=30[f];[b][f]overlay=0:0:shortest=1,format=yuv420p[out]" \
  -map "[out]" -map 3:a -c:v libx264 -preset veryfast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 96k -movflags +faststart "$3"
rm -rf "$tmp"
