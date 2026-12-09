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
SOCIAL_DIR = "/home/claude/zopli/zopli/web/public/images/social/"
import os

def media_for(r):
    """Picture URLs and alt texts for a post, plus the format to publish as."""
    if r["kind"] == "Drop":
        cid = CANDIDATE[(r["date"], r["tag"])]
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
with open("Zopli Metricool 50 posts.csv","w",newline="",encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); w.writerows(out)
print(len(out), "rows,", len(cols), "columns;", len(out) - len(missing), "with media")
for m_ in missing: print("  film:", *m_)
