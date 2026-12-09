# Daily drop reels

One 9:16 reel per drop, about 6 seconds, for Instagram Reels, Facebook Reels,
TikTok and YouTube Shorts. Runs in the Higgsfield sandbox (ffmpeg, ImageMagick).

1. `prep.sh <product image url> start.jpg` pads the real product photo to the reel window.
2. Upload start.jpg to Higgsfield and animate it: model `minimax_hailuo`, variant
   `minimax-2.3-fast`, 6 s, 768, start_image. About 4 credits. Prompt: slow camera
   push-in, product stays exactly as in the photo, no hands, no people, no text.
3. Check the first and last frames. If the product changed at all, or the item is
   shown on a person, skip AI and use `assemble_kb.sh` on start.jpg instead.
4. `assemble.sh <clip url> https://www.zopli.io/card/reel/<candidate id>.png out.mp4`
5. Upload out.mp4 to Higgsfield; its cloudfront link goes in Metricool and in
   the `drop_reels` table.
