import csv
from posts import rows
cols = ["Text","Date","Time","Draft","Facebook","Twitter/X","LinkedIn","GBP","Instagram","Pinterest","TikTok","YouTube","Threads","Bluesky"]
cols += [f"Picture Url {i}" for i in range(1,11)] + [f"Alt text picture {i}" for i in range(1,11)]
cols += ["Document title","Shortener","Video Thumbnail Url","Video Cover Frame","Twitter/X Can reply","Twitter/X Type","Twitter/X Poll Duration minutes"]
cols += [f"Twitter/X Poll Option {i}" for i in range(1,5)]
cols += ["Pinterest Board","Pinterest Pin Title","Pinterest Pin Link","Pinterest Pin New Format","Instagram Post Type","Instagram Show Reel On Feed",
         "YouTube Video Title","YouTube Video Type","YouTube Video Privacy","YouTube video for kids","YouTube Video Category","YouTube Video Tags","YouTube Playlist","YouTube Notify Subscribers",
         "GBP Post Type","Facebook Post Type","Facebook Title","First Comment Text","TikTok Title","TikTok disable comments","TikTok disable duet","TikTok disable stitch",
         "TikTok Post Privacy (personal accounts only)","TikTok Branded Content (personal accounts only)","TikTok Your Brand (personal accounts only)","TikTok Auto Add Music (personal accounts only)",
         "TikTok Photo Cover Index","TikTok musicId","TikTok music title","TikTok music author","TikTok music previewUrl","TikTok music thumbnailUrl","TikTok music soundVolume","TikTok music originalVolume","TikTok music startMillis","TikTok music endMillis",
         "LinkedIn Type","LinkedIn Poll Question"] + [f"LinkedIn Poll Option {i}" for i in range(1,5)] + ["LinkedIn Poll Duration","LinkedIn Show link preview","LinkedIn Images as Carousel","Threads Reply Control","Threads Is Spoiler","Threads Post Type","Brand name (Optional)"]
assert len(cols) == len(set(cols))
SITE = "https://www.zopli.io"
SOC = SITE + "/images/social/"
CANDIDATE = {  # staged drop candidates: (date, tag) -> id for the share card
    ("2026-12-10","Dyson"): "ca4399b9-7969-41de-bddd-23471f28e107",
    ("2026-12-11","Balmain"): "a91524eb-876d-44fb-8d67-8073374f5ea8",
    ("2026-12-11","TomFord"): "24adb284-da99-43a7-83cf-c8d6415dbd34",
    ("2026-12-11","Versace"): "06d481f7-595c-453b-a76a-274b935935f8",
    ("2026-12-12","Tods"): "b2575773-a2d0-4b68-965f-a20cb12e4eb6",
    ("2026-12-12","Chloe"): "68fd10de-57b7-45df-a199-8bf931c7e7a9",
    ("2026-12-12","Bose"): "a3b95297-e4e9-4202-8df0-431e9f836c02",
    ("2026-12-13","Loewe"): "4ce7886e-d7f7-469b-8770-88c5e8d3f3cc",
    ("2026-12-13","Chloe"): "c452056b-ff34-42d2-9c38-3dd12d8618b8",
    ("2026-12-13","Dyson"): "befaf3bf-b429-40a8-8436-582faf0e46aa",
    ("2026-12-14","Marni"): "4b794f77-13ec-47bd-b848-ac8c38cbe41c",
    ("2026-12-14","Rabanne"): "cc7da4b6-31ea-4833-85fe-010678c18c31",
    ("2026-12-15","Savette"): "f4f9275b-9bc7-4fc4-9b39-09161776084f",
    ("2026-12-15","ElieSaab"): "f0fd1819-bb25-49b5-9210-a7d733066c99",
    ("2026-12-18","MaisonMargiela"): "97098d4c-0784-4925-8ce6-f5b9dca78401",
}
HF = "https://d2ol7oe51mr4n9.cloudfront.net/user_3G8cbmmifcWVqzSC8KibofcyHUT/"
REELS = {  # candidate id -> daily drop reel (also stored in the drop_reels table)
    "ca4399b9-7969-41de-bddd-23471f28e107": HF + "82abd7b7-136c-49da-b25b-18a23fad2aaa.mp4",
    "a91524eb-876d-44fb-8d67-8073374f5ea8": HF + "d9b53503-bc18-4f38-a59c-f7c0cb386ca1.mp4",
    "24adb284-da99-43a7-83cf-c8d6415dbd34": HF + "feea0156-2c10-48aa-9d33-61a124fb2e66.mp4",
    "06d481f7-595c-453b-a76a-274b935935f8": HF + "708d354d-c107-4767-86a1-82dbbf749858.mp4",
    "b2575773-a2d0-4b68-965f-a20cb12e4eb6": HF + "7d0da899-9983-4152-a369-699506d0d5ba.mp4",
    "a3b95297-e4e9-4202-8df0-431e9f836c02": HF + "a604b3eb-29b6-4b8e-8380-24b8476d1078.mp4",
    "68fd10de-57b7-45df-a199-8bf931c7e7a9": HF + "bc59de4a-0e8f-4de4-9a58-f0c76b9bf0ef.mp4",
    "4ce7886e-d7f7-469b-8770-88c5e8d3f3cc": HF + "d3a409cf-0f5d-418d-bc65-a2b7b4a7a004.mp4",
    "c452056b-ff34-42d2-9c38-3dd12d8618b8": HF + "9547a1b8-4f00-4b71-b551-ea1d78885c75.mp4",
    "befaf3bf-b429-40a8-8436-582faf0e46aa": HF + "a44890ad-84be-4e48-9019-b600087a7bf2.mp4",
    "4b794f77-13ec-47bd-b848-ac8c38cbe41c": HF + "2112560b-5083-423f-882d-31639e9e8f63.mp4",
    "cc7da4b6-31ea-4833-85fe-010678c18c31": HF + "cb3f733a-e44e-4e1f-a9ec-6e387a9375eb.mp4",
    "f4f9275b-9bc7-4fc4-9b39-09161776084f": HF + "14c3e4d1-7b97-44f0-9711-66d0d02835b4.mp4",
    "f0fd1819-bb25-49b5-9210-a7d733066c99": HF + "6b1d9f1f-c502-4c3b-8a3e-3ea66f1156a3.mp4",
    "97098d4c-0784-4925-8ce6-f5b9dca78401": HF + "d8c2bb0c-e336-4ec7-9d5b-0eec252cfe6c.mp4",
}
SOCIAL_DIR = "/home/claude/zopli/zopli/web/public/images/social/"
import os

def media_for(r):
    """Picture URLs and alt texts for a post, plus the format to publish as."""
    if r["kind"] == "Drop":
        cid = CANDIDATE[(r["date"], r["tag"])]
        if cid in REELS:  # the daily drop reel (9:16 video) made from the real product photo
            return "Reel", [REELS[cid]], [""]
        return "Post", [f"{SITE}/card/feed/{cid}.png"], [r["title"].split(": ",1)[1] + ", with today's price and savings"]
    d, f = r["date"], r["fmt"]
    if f == "Post":
        return "Post", [SOC + f"post-{d}.png"], [r["hook"]]
    if f == "Carousel":
        files = sorted(x for x in os.listdir(SOCIAL_DIR) if x.startswith(f"carousel-{d}-"))
        return "Carousel", [SOC + x for x in files], [f"{r['title']}, slide {i+1}" for i in range(len(files))]
    if f == "Story":
        return "Story", [SOC + f"story-{d}.png"], [r["hook"]]
    if f == "Reel" and os.path.exists(SOCIAL_DIR + f"teaser-{d}.mp4"):
        return "Reel", [SOC + f"teaser-{d}.mp4"], [""]
    return "Reel", [], []   # Dre films this one

out = []
missing = []
# Drop posts now come from the daily social pack (/pack/<candidate id>.csv),
# made once a drop is approved, so this file holds the 35 brand posts only.
rows = [r for r in rows if r["kind"] != "Drop"]
for r in rows:
    fmt, pics, alts = media_for(r)
    for u in pics:
        if u.startswith(SOC): assert os.path.exists(SOCIAL_DIR + u[len(SOC):]), u
    if not pics: missing.append((r["date"], r["title"]))
    r = {**r, "fmt": fmt}
    d = {c: "" for c in cols}
    d.update({"Text": r["text"], "Date": r["date"], "Time": r["time"], "Draft": "TRUE",
              "Twitter/X": "FALSE", "LinkedIn": "FALSE", "GBP": "FALSE", "Pinterest": "FALSE", "Threads": "FALSE", "Bluesky": "FALSE"})
    for i, (u, a) in enumerate(zip(pics, alts), start=1):
        d[f"Picture Url {i}"] = u
        if not u.endswith(".mp4"): d[f"Alt text picture {i}"] = a
    f = r["fmt"]
    if f == "Reel":
        d.update({"Facebook":"TRUE","Instagram":"TRUE","TikTok":"TRUE","YouTube":"TRUE",
                  "Instagram Post Type":"REEL","Instagram Show Reel On Feed":"TRUE","Facebook Post Type":"REEL",
                  "YouTube Video Title": r["yt_title"],"YouTube Video Type":"SHORT","YouTube Video Privacy":"PUBLIC","YouTube video for kids":"FALSE"})
    elif f in ("Post","Carousel"):
        d.update({"Facebook":"TRUE","Instagram":"TRUE","TikTok":"TRUE","YouTube":"FALSE",
                  "Instagram Post Type":"POST","Facebook Post Type":"POST","TikTok Title": r["title"][:90]})
    else:  # Story
        d.update({"Facebook":"TRUE","Instagram":"TRUE","TikTok":"FALSE","YouTube":"FALSE",
                  "Instagram Post Type":"STORY","Facebook Post Type":"STORY"})
    out.append(d)
with open("Zopli Metricool brand posts.csv","w",newline="",encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); w.writerows(out)
print(len(out), "rows,", len(cols), "columns;", len(out) - len(missing), "with media")
for m_ in missing: print("  film:", *m_)
