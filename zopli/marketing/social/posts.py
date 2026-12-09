# Zopli launch content: 50 posts. 15 drop posts (one per queued candidate; use only the
# one approved for that day) + 35 evening brand posts. No em dashes anywhere.
DROP_TAGS = "#ZopliDrop #LuxuryForLess #DealOfTheDay"
BRAND_TAGS = "#Zopli #LuxuryForLess #OneDealADay"
DISC = "Zopli may earn a commission."

drops = [
 # date, slot note, brand tag, short name, full title, price, ref, store, extra, showpiece
 ("2026-12-10","Dyson","Dyson Supersonic Nural","Dyson Supersonic Nural hair dryer", "299.99","429.99","Dyson","", False),
 ("2026-12-11","Balmain","Balmain backpack","Balmain Pulse monogram backpack","998","2,495","SSENSE","", True),
 ("2026-12-11","TomFord","Tom Ford dress","Tom Ford black metallic midi dress","359","2,390","SSENSE","", True),
 ("2026-12-11","Versace","Versace clutch","Versace Vivian embellished suede clutch","2,095","4,190","SSENSE","", True),
 ("2026-12-12","Tods","Tod's mini bag","Tod's T Signature mini suede bag","938","2,345","Mytheresa","", False),
 ("2026-12-12","Chloe","Chloé Marcie bag","Chloé Marcie fringe leather shoulder bag","1,195","2,390","NET-A-PORTER","", False),
 ("2026-12-12","Bose","Bose QC Ultra","Bose QuietComfort Ultra headphones (2nd Gen)","349","449","Bose","Bose's sale runs through December 26.", False),
 ("2026-12-13","Loewe","LOEWE tote","LOEWE Verano striped canvas tote","1,260","3,150","NET-A-PORTER","", False),
 ("2026-12-13","Chloe","Chloé Bracelet bag","Chloé Bracelet glossed leather bag","1,425","2,850","NET-A-PORTER","", False),
 ("2026-12-13","Dyson","Dyson Airwrap i.d.","Dyson Airwrap i.d. multi-styler","499.99","649.99","Dyson","", False),
 ("2026-12-14","Marni","Marni Trunkette","Marni Trunkette leather bag in lilac","1,300","2,600","SSENSE","", False),
 ("2026-12-14","Rabanne","Rabanne 1969 Nano","Rabanne 1969 Nano chainmail bag","1,095","2,190","SSENSE","", False),
 ("2026-12-15","Savette","Savette Tondo","Savette Tondo small satin bag","447","1,490","NET-A-PORTER","Final sale at NET-A-PORTER: no returns.", False),
 ("2026-12-15","ElieSaab","Elie Saab clutch","Elie Saab Midnight pearl suede clutch","1,005","2,010","Mytheresa","", False),
 ("2026-12-18","MaisonMargiela","Margiela bag","Maison Margiela East West leather bag","1,836","4,590","NET-A-PORTER","", True),
]

def save(price, ref):
    p = float(price.replace(",","")); r = float(ref.replace(",",""))
    s = r - p
    return f"{s:,.2f}" if s != int(s) else f"{int(s):,}"

rows = []
for (date, tag, short, title, price, ref, store, extra, show) in drops:
    sv = save(price, ref)
    lead = "Showpiece Friday" if show else "Today's drop"
    text = (f"{lead}: {title}. ${price}, normally ${ref}. You save ${sv}. "
            f"Sold new by {store}. {extra + ' ' if extra else ''}"
            f"One deal a day at zopli.io, link in bio. {DISC} {DROP_TAGS} #{tag}")
    yt = f"{short} for ${price} (save ${sv}) #shorts"
    assert len(yt) <= 100, yt
    rows.append(dict(
        date=date, time="09:00:00", kind="Drop", fmt="Reel", tag=tag,
        title=f"{'Showpiece' if show else 'Drop'}: {title}",
        hook=f"${ref} {short}. ${price} today.",
        visual="Screen-record the drop page on your phone for 7 to 10 seconds: photo, price, struck-out price and \"You save\" line in view.",
        text=text, yt_title=yt,
        note="Use only if this item is approved for this date; delete the other drafts for the day. Tap Check listing first." + (" Confirm the $1,260 price before posting." if tag=="Loewe" else ""),
    ))

E = []  # evening brand posts: date, format, title, hook/on-screen, visual, caption, yt title (video only)
def ev(date, fmt, title, hook, visual, cap, yt=""):
    E.append(dict(date=date, time="18:00:00", kind="Brand", fmt=fmt, title=title, hook=hook, visual=visual,
                  text=f"{cap} {BRAND_TAGS}", yt_title=yt, note=""))

TEASER_VIS = "Black screen, white text reveal, then a blurred photo. 6 to 8 seconds."
TEASER = ("Tomorrow is Showpiece Friday: one piece worth $1,000 or more at full price, at half off or better. "
          "It drops at midnight Eastern and lands in your inbox at 7 a.m. Free signup, link in bio.")

ev("2026-12-10","Reel","Teaser: first Showpiece Friday","Tomorrow: the first Showpiece.",TEASER_VIS,
   "Tomorrow is the first Showpiece Friday: one piece worth $1,000 or more at full price, at half off or better. Drops at midnight Eastern. Free email signup, link in bio.",
   "Tomorrow: the first Zopli Showpiece Friday #shorts")
ev("2026-12-11","Reel","What is Zopli?","One luxury deal a day. That's it.","Dre to camera, 15 seconds, then the drop page on screen.",
   "Zopli is one luxury deal a day. No endless scrolling, no fake sales: one designer piece or premium gadget, sold new, with the real savings in dollars. Free by email, link in bio.",
   "Zopli: one luxury deal a day #shorts")
ev("2026-12-12","Carousel","How a drop makes the cut","4 checks before anything drops.","4 slides: New only / Sold by the brand or a retailer we vet / Price checked at the store / Real savings in dollars.",
   "Before anything drops on Zopli it passes four checks. It's new, never used. It's sold by the brand or a retailer we vet. We check the price at the store that day. And the savings have to be real, shown in dollars. Swipe through.")
ev("2026-12-13","Post","You pay the store, not us","We never see your card.","One clean graphic: \"You pay the store directly. Zopli never sees your card.\"",
   "How buying from a Zopli drop works: you tap through and pay the store directly, on its own checkout. Zopli never sees your card, your billing address or your shipping address. Returns go through the store too.")
ev("2026-12-14","Story","Poll: ponder or pass","$2,500 bag for $1,000?","Story with a poll sticker: Ponder / Pass.",
   "Quick one: a $2,500 designer bag for $1,000. Ponder or pass? Vote in our story.")
ev("2026-12-15","Reel","Why new only","No used. No arguments.","Dre to camera, 15 seconds.",
   "Why Zopli only drops new items: no guessing about condition, no arguments about wear, no surprises at the door. If it's on Zopli, it's new and sold by the brand or a retailer we vet.",
   "Why Zopli only drops new items #shorts")
ev("2026-12-16","Carousel","3 rules for gifting luxury for less","Gift luxury without paying luxury prices.","3 slides: Buy new from a real retailer / Judge the dollars saved, not the % / Check the store's return policy first.",
   "Three rules for gifting luxury without paying luxury prices. Buy new, from a real retailer. Judge a deal by the dollars you save, not the percentage. And check the store's return policy before you buy. Zopli does the first two for you every day.")
ev("2026-12-17","Reel","Teaser: Showpiece Friday","Tomorrow: Showpiece Friday.",TEASER_VIS, TEASER, "Tomorrow: Zopli Showpiece Friday #shorts")
ev("2026-12-18","Post","Showpiece Friday explained","Every Friday. One big one.","Graphic: \"Every Friday: one piece worth $1,000+ at half off or better.\"",
   "Every Friday on Zopli is Showpiece Friday: one piece worth $1,000 or more at full price, at half off or better. The rest of the week, most drops land between $150 and $1,000.")
ev("2026-12-19","Reel","Why I started Zopli","I'm Dre. Here's why Zopli exists.","Dre to camera in Miami, 20 to 30 seconds.",
   "I'm Dre, founder of Zopli, in Miami. I built Zopli because finding a real deal on something good takes hours of scrolling. So I do the scrolling, and you get one great deal a day.",
   "Why I started Zopli #shorts")
ev("2026-12-20","Post","Dollars beat percentages","40% off what?","Graphic: \"40% off\" crossed out, \"You save $1,497\" in big type.",
   "Percent off can hide a small saving. That's why every Zopli drop leads with the dollars: \"You save $1,497\" tells you exactly what stays in your pocket.")
ev("2026-12-21","Reel","Behind the scenes: checking a price","What I check before a drop goes live.","Screen recording: opening the store listing and checking the price and stock.",
   "Behind the scenes: before a drop goes live, I open the store's own listing and check the price and stock that day. If the price moved, the drop gets updated or swapped.",
   "What I check before every Zopli drop #shorts")
ev("2026-12-22","Post","Holiday shipping reminder","Check the cutoff before you buy.","Graphic: calendar with \"Check the store's holiday shipping cutoff.\"",
   "Shopping a drop as a gift this week? Check the store's holiday shipping cutoff on its checkout page before you buy. Every store sets its own.")
ev("2026-12-23","Story","Poll: bags or tech","What should we hunt next?","Story poll sticker: Bags / Tech.",
   "Help pick what we hunt for next: designer bags or premium tech? Vote in our story.")
ev("2026-12-24","Reel","Christmas Eve teaser","Christmas Day Showpiece.",TEASER_VIS,
   "Merry Christmas Eve. Tomorrow's drop is a Showpiece: one piece worth $1,000 or more at full price, at half off or better. Drops at midnight Eastern.",
   "Christmas Day Showpiece on Zopli #shorts")
ev("2026-12-25","Post","Merry Christmas","Merry Christmas from Zopli.","Simple branded graphic.",
   "Merry Christmas from Zopli. Thank you for being here for the first weeks. Today's drop is live, link in bio.")
ev("2026-12-26","Reel","After-holiday sales","Designer sales often go deeper now.","Dre to camera, 15 seconds.",
   "Designer sales often go deeper after the holidays, and not every \"sale\" is a deal. We check the real price at the store before anything drops.",
   "After-holiday designer sales: what's real #shorts")
ev("2026-12-27","Post","Get it by email","Your 7 a.m. deal.","Graphic: inbox with \"Today's drop\" email.",
   "Get the daily drop in your inbox at 7 a.m. Eastern. One email, one deal, unsubscribe in one click. Free signup, link in bio.")
ev("2026-12-28","Carousel","Is it real?","Every drop: new, from a real store.","3 slides: Sold new / By the brand or a retailer we vet / If a seller isn't an authorized dealer, the drop says so.",
   "\"Is it real?\" Every Zopli drop is sold new by the brand or a retailer we vet. If a seller isn't an authorized dealer for the brand, the drop says so and names whose warranty applies.")
ev("2026-12-29","Post","Tag a friend","Tag the friend who always finds the deal.","Graphic with the line in big type.",
   "Tag the friend who always finds the deal. Then tell them about Zopli: one luxury deal a day, free.")
ev("2026-12-30","Story","Question: $1,000 saved","What would you do with $1,000 saved?","Story question sticker.",
   "If a Zopli drop saved you $1,000, what would you do with it? Answer in our story.")
ev("2026-12-31","Reel","New Year's Day Showpiece teaser","2027 starts with a Showpiece.",TEASER_VIS,
   "Happy New Year's Eve. 2027 starts with a Showpiece: one piece worth $1,000 or more at full price, at half off or better. Drops at midnight Eastern.",
   "2027 starts with a Zopli Showpiece #shorts")
ev("2027-01-01","Post","New Year","Spend less on luxury. Not less luxury.","Branded graphic.",
   "Happy New Year from Zopli. This year: spend less on luxury, not less luxury. One deal a day, link in bio.")
ev("2027-01-02","Reel","Zopli in 10 seconds a day","How to use Zopli.","Screen recording: open email, tap drop, see price, done.",
   "How to use Zopli in 10 seconds a day: open the 7 a.m. email, see the deal, buy it or skip it. That's the whole thing.",
   "How Zopli works in 10 seconds #shorts")
ev("2027-01-03","Post","What original retail means","Why we show the was price.","Graphic: \"Original retail\" vs \"Today\" price card.",
   "On designer drops, the struck-out price is the store's original retail price, and today's price is what you pay at the store. The difference is your saving, in dollars.")
ev("2027-01-04","Reel","Founder Q&A","You asked, I answered.","Dre answers 2 or 3 real DMs to camera.",
   "You asked, I answered: your questions about Zopli. Keep them coming in the DMs.",
   "Zopli founder Q&A #shorts")
ev("2027-01-05","Post","One great deal","One great deal beats 100 okay ones.","Big-type graphic.",
   "We'd rather show you one great deal than a hundred okay ones. That's the whole idea behind Zopli.")
ev("2027-01-06","Story","Question: next brand","Which brand should we hunt?","Story question sticker.",
   "Which brand should we hunt for next? Tell us in our story.")
ev("2027-01-07","Reel","Teaser: Showpiece Friday","Tomorrow: Showpiece Friday.",TEASER_VIS, TEASER, "Tomorrow: Zopli Showpiece Friday #shorts")
ev("2027-01-08","Story","Showpiece reminder","Never miss a Showpiece.","Story with a reminder sticker for next Friday.",
   "Did you catch today's Showpiece? Set a reminder for next Friday so you never miss one.")
ev("2027-01-09","Reel","Behind the scenes: a deal we rejected","This \"sale\" didn't make the cut.","Screen recording of a listing with a small discount, then a red X.",
   "Not every sale makes Zopli. A \"sale\" that only takes a little off doesn't make the cut. Over $1,000, it has to be half off or better.",
   "Why this designer sale didn't make Zopli #shorts")
ev("2027-01-10","Post","Never miss a drop","Free. Daily. 7 a.m.","Graphic: \"One email a day. One deal.\"",
   "Never miss a drop: get it free by email every morning at 7 a.m. Eastern. Link in bio.")
ev("2027-01-11","Carousel","Returns, explained","Who handles returns?","3 slides: The store handles returns / Its policy applies / Final sale is flagged on the drop.",
   "Who handles returns on a Zopli drop? The store you bought from, under its own policy. If an item is final sale, the drop says so in plain words before you buy.")
ev("2027-01-12","Reel","First month lessons","What a month of Zopli taught me.","Dre to camera, 20 to 30 seconds.",
   "One month of Zopli. Here's what I learned picking one deal a day, and what's coming next.",
   "One month of Zopli: what I learned #shorts")
ev("2027-01-13","Story","Poll: favorite drop","Which drop was your favorite?","Story poll with two past drops.",
   "Which drop was your favorite so far? Vote in our story.")

rows += E
assert len(rows) == 50, len(rows)
for r in rows:
    for k in ("text","title","hook","visual","yt_title","note"):
        assert "—" not in r[k] and "–" not in r[k], (k, r[k])
