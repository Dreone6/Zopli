import { useMemo, useState } from "react";
import { supabase } from "../lib/supabase";

/**
 * Founder form: add a product by hand to the approval queue.
 * The database (admin_stage_manual_candidate) runs the same checks as an
 * engine pick and computes the discount itself; this form only collects input.
 */

export const DROP_CATEGORIES = [
  "Designer Bags & Accessories",
  "Watches & Jewelry",
  "Premium Tech & Audio",
  "Designer Fashion & Footwear",
  "Luxury Home & Kitchen",
  "Fragrance & Grooming",
];

const NETWORKS = ["impact", "cj", "awin", "rakuten", "avantlink", "partnerize", "flexoffers", "sovrn", "amazon", "direct"];

// Mirrors luxury_merchants in engine/config.yaml. New items only (founder
// rule, December 9, 2026): no resale or refurbished shops.
const RETAILER_BASIS = {
  Mytheresa: "authorized_retailer",
  FARFETCH: "authorized_retailer",
  "MR PORTER": "authorized_retailer",
  "NET-A-PORTER": "authorized_retailer",
  SSENSE: "authorized_retailer",
  Nordstrom: "authorized_retailer",
  "Nordstrom Rack": "authorized_retailer",
  "Bloomingdale's": "authorized_retailer",
  Wempe: "authorized_retailer",
  "Blue Nile": "authorized_retailer",
  "B&H Photo": "authorized_retailer",
  DJI: "authorized_retailer",
  Sonos: "authorized_retailer",
  Bose: "authorized_retailer",
  "Bang & Olufsen": "authorized_retailer",
  Dyson: "authorized_retailer",
  Samsung: "authorized_retailer",
  "Neiman Marcus": "authorized_retailer",
  "Saks Fifth Avenue": "authorized_retailer",
  "Bergdorf Goodman": "authorized_retailer",
  FWRD: "authorized_retailer",
  "Rue La La": "authorized_retailer",
  Gilt: "authorized_retailer",
  Burberry: "authorized_retailer",
  "Jimmy Choo": "authorized_retailer",
  "Ralph Lauren": "authorized_retailer",
  Montblanc: "authorized_retailer",
  "Canada Goose": "authorized_retailer",
  Swarovski: "authorized_retailer",
  "Coach Outlet": "authorized_retailer",
  Jomashop: "independent_retailer",
  Ashford: "independent_retailer",
  FragranceNet: "independent_retailer",
  FragranceX: "independent_retailer",
};

const BASIS_OPTIONS = [
  ["authorized_retailer", "Authorized retailer"],
  ["independent_retailer", "Independent retailer (needs a note)"],
  ["reviews", "Reviews: 4.0+ stars and 100+ reviews"],
];

// What the "was" price is. Designer pieces on sale have no 90-day history, so
// they compare against original retail and need a bigger cut.
const PRICE_BASIS_OPTIONS = [
  ["typical_90d", "Its typical price over the last 90 days"],
  ["new_retail", "Original retail (designer sale)"],
];

// Mirrors price_strategy in engine/config.yaml.
const PRICE_STRATEGY = {
  showpieceWeekday: 5, // Friday (0 = Sunday)
  showpieceWeekdayName: "Fridays",
  everydayMax: 2000,
  sweetSpotMin: 150,
  sweetSpotMax: 1000,
  showpieceMinReference: 1000, // worth $1,000+ at full price
  showpieceMinDiscount: 50, // and at least half off
  bigTicketOver: 1000, // any drop over $1,000 must be a jaw-dropping deal
  bigTicketMinDiscount: 50,
};

function dropTypeFor(isoDate) {
  const day = new Date(`${isoDate}T12:00:00Z`).getUTCDay();
  return day === PRICE_STRATEGY.showpieceWeekday ? "showpiece" : "everyday";
}

function priceFit(price, reference, dropType) {
  const p = Number(price);
  if (!p) return null;
  const { everydayMax, sweetSpotMin, sweetSpotMax, showpieceMinReference, showpieceMinDiscount, showpieceWeekdayName } =
    PRICE_STRATEGY;
  if (dropType === "showpiece") {
    const ref = Number(reference);
    const off = ref > p ? Math.round(((ref - p) / ref) * 100) : 0;
    if (!ref || ref < showpieceMinReference) {
      return { ok: false, text: `Showpieces should be worth $${showpieceMinReference.toLocaleString()} or more at full price.` };
    }
    if (off < showpieceMinDiscount) {
      return { ok: false, text: `Showpieces need at least ${showpieceMinDiscount}% off. This is ${off}% off.` };
    }
    return { ok: true, text: `Showpiece-worthy: ${off}% off a $${ref.toLocaleString()} item.` };
  }
  const refAll = Number(reference);
  const offAll = refAll > p ? Math.round(((refAll - p) / refAll) * 100) : 0;
  if (p > PRICE_STRATEGY.bigTicketOver && offAll < PRICE_STRATEGY.bigTicketMinDiscount) {
    return { ok: false, text: `Over $${PRICE_STRATEGY.bigTicketOver.toLocaleString()} it has to be at least ${PRICE_STRATEGY.bigTicketMinDiscount}% off. This is ${offAll}% off.` };
  }
  if (p > everydayMax) {
    return { ok: false, text: `Over $${everydayMax.toLocaleString()}: save it for the Showpiece (${showpieceWeekdayName}).` };
  }
  if (p < sweetSpotMin || p > sweetSpotMax) {
    return { ok: false, text: `Outside the $${sweetSpotMin} to $${sweetSpotMax.toLocaleString()} sweet spot. Fine for a standout deal.` };
  }
  return { ok: true, text: `In the $${sweetSpotMin} to $${sweetSpotMax.toLocaleString()} sweet spot.` };
}

function tomorrowInNewYork() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date(Date.now() + 24 * 60 * 60 * 1000));
  return parts;
}

const EMPTY = {
  date: tomorrowInNewYork(),
  drop_type: dropTypeFor(tomorrowInNewYork()),
  title: "",
  brand: "",
  merchant_name: "",
  category: DROP_CATEGORIES[0],
  affiliate_url: "",
  affiliate_network: "impact",
  image_url: "",
  gallery_images: "",
  current_price: "",
  typical_90d_price: "",
  price_basis: "typical_90d",
  quality_basis: "authorized_retailer",
  quality_note: "",
  rating: "",
  review_count: "",
  rating_source: "",
  rating_source_url: "",
  owner_summary: "",
  promo_code: "",
  pros: "",
  cons: "",
  vendor_description: "",
};

function Field({ label, hint, children }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13.5 }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      {children}
      {hint && <span style={{ fontSize: 12, color: "var(--z-ink-muted)" }}>{hint}</span>}
    </label>
  );
}

export default function ManualDropForm({ onStaged }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const isRetailBasis = form.price_basis === "new_retail";
  const discount = useMemo(() => {
    const now = Number(form.current_price);
    const ref = Number(form.typical_90d_price);
    if (!now || !ref || ref <= 0) return null;
    return Math.round(((ref - now) / ref) * 1000) / 10;
  }, [form.current_price, form.typical_90d_price]);
  const needed = isRetailBasis ? 30 : 20;
  const fit = priceFit(form.current_price, form.typical_90d_price, form.drop_type);

  function set(key) {
    return (e) => {
      const value = e.target.value;
      setForm((f) => {
        const next = { ...f, [key]: value };
        if (key === "merchant_name" && RETAILER_BASIS[value]) next.quality_basis = RETAILER_BASIS[value];
        if (key === "date" && value) next.drop_type = dropTypeFor(value);
        return next;
      });
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const editorial = [
      ...form.pros.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => `+ ${l}`),
      ...form.cons.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => `- ${l}`),
    ].join("\n");
    const payload = {
      title: form.title,
      brand: form.brand,
      merchant_name: form.merchant_name,
      category: form.category,
      affiliate_url: form.affiliate_url.trim(),
      affiliate_network: form.affiliate_network,
      image_url: form.image_url.trim(),
      gallery_images: form.gallery_images
        .split(/\s+/)
        .map((l) => l.trim())
        .filter((l) => /^https:\/\//i.test(l))
        .slice(0, 7),
      current_price: form.current_price,
      typical_90d_price: form.typical_90d_price,
      price_basis: form.price_basis,
      item_condition: "new",
      quality_basis: form.quality_basis,
      quality_note: form.quality_note,
      rating: form.rating,
      review_count: form.review_count,
      rating_source: form.rating_source,
      rating_source_url: form.rating_source_url.trim(),
      owner_summary: form.owner_summary,
      promo_code: form.promo_code,
      vendor_description: form.vendor_description,
      editorial_markdown: editorial,
      drop_type: form.drop_type,
    };
    const { error } = await supabase.rpc("admin_stage_manual_candidate", { p_date: form.date, p_payload: payload });
    setBusy(false);
    if (error) {
      setMessage(`Not added: ${error.message}`);
      return;
    }
    setMessage(`Added "${form.title}" to the queue for ${form.date}. Approve it below when you're ready.`);
    setForm({ ...EMPTY, date: form.date, drop_type: form.drop_type });
    if (onStaged) onStaged();
  }

  const input = { padding: "10px 12px", width: "100%" };

  return (
    <div style={{ margin: "8px 0 24px", padding: 16, border: "1px solid var(--z-line, #e5e5e5)", borderRadius: 12 }}>
      <button type="button" className="z-btn-ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Close" : "Add a product by hand"}
      </button>
      {open && (
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12, marginTop: 12, maxWidth: 640 }}>
          <Field label="Drop date" hint="New York date the drop goes live.">
            <input type="date" required value={form.date} onChange={set("date")} className="z-input" style={input} />
          </Field>
          <Field label="Drop type" hint={`${PRICE_STRATEGY.showpieceWeekdayName} are the weekly Showpiece (worth $${PRICE_STRATEGY.showpieceMinReference.toLocaleString()}+, at least ${PRICE_STRATEGY.showpieceMinDiscount}% off). Other days favor $${PRICE_STRATEGY.sweetSpotMin} to $${PRICE_STRATEGY.sweetSpotMax.toLocaleString()}.`}>
            <select value={form.drop_type} onChange={set("drop_type")} className="z-input" style={input}>
              <option value="everyday">Everyday</option>
              <option value="showpiece">Weekly Showpiece</option>
            </select>
          </Field>
          <Field label="Product title">
            <input required value={form.title} onChange={set("title")} className="z-input" style={input} placeholder="Louis Vuitton Neverfull MM" />
          </Field>
          <Field label="Brand">
            <input required value={form.brand} onChange={set("brand")} className="z-input" style={input} />
          </Field>
          <Field label="Retailer" hint="Pick from the list to fill in the quality basis.">
            <input required list="zopli-retailers" value={form.merchant_name} onChange={set("merchant_name")} className="z-input" style={input} />
            <datalist id="zopli-retailers">
              {Object.keys(RETAILER_BASIS).map((r) => <option key={r} value={r} />)}
            </datalist>
          </Field>
          <Field label="Category">
            <select value={form.category} onChange={set("category")} className="z-input" style={input}>
              {DROP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Product link (your affiliate link)" hint="Must start with https://">
            <input required type="url" value={form.affiliate_url} onChange={set("affiliate_url")} className="z-input" style={input} />
          </Field>
          <Field label="Network">
            <select value={form.affiliate_network} onChange={set("affiliate_network")} className="z-input" style={input}>
              {NETWORKS.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <Field label="Image link" hint="Use the retailer's product image URL.">
            <input type="url" value={form.image_url} onChange={set("image_url")} className="z-input" style={input} />
          </Field>
          <Field label="More photo links (optional)" hint="One per line, up to 7. Shoppers swipe through them.">
            <textarea value={form.gallery_images} onChange={set("gallery_images")} className="z-input" style={{ ...input, minHeight: 70 }} />
          </Field>
          <Field label="Quality basis">
            <select value={form.quality_basis} onChange={set("quality_basis")} className="z-input" style={input}>
              {BASIS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          {form.quality_basis === "independent_retailer" && (
            <Field
              label="Note shown on the drop"
              hint="Required: say the seller is not an authorized dealer and whose warranty applies."
            >
              <textarea value={form.quality_note} onChange={set("quality_note")} className="z-input" style={{ ...input, minHeight: 70 }} />
            </Field>
          )}
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 1fr" }}>
            <Field label={form.quality_basis === "reviews" ? "Rating" : "Rating (optional)"}>
              <input inputMode="decimal" value={form.rating} onChange={set("rating")} className="z-input" style={input} placeholder="4.6" />
            </Field>
            <Field label="Number of reviews">
              <input inputMode="numeric" value={form.review_count} onChange={set("review_count")} className="z-input" style={input} placeholder="850" />
            </Field>
          </div>
          {form.rating && (
            <>
              <Field label="Where the rating comes from" hint="Store name, e.g. Nordstrom. Amazon ratings can't be shown outside Amazon's API.">
                <input value={form.rating_source} onChange={set("rating_source")} className="z-input" style={input} placeholder="Nordstrom" />
              </Field>
              <Field label="Link to those reviews">
                <input type="url" value={form.rating_source_url} onChange={set("rating_source_url")} className="z-input" style={input} placeholder="https://" />
              </Field>
            </>
          )}
          <Field
            label="What owners say (in your words)"
            hint="Read the real reviews, then sum them up yourself: what people love and what they complain about. Don't paste reviewers' text."
          >
            <textarea value={form.owner_summary} onChange={set("owner_summary")} className="z-input" style={{ ...input, minHeight: 80 }} />
          </Field>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--z-ink-muted)" }}>
            New items only. No pre-owned, no refurbished.
          </p>
          <Field label="Compare the price to">
            <select value={form.price_basis} onChange={set("price_basis")} className="z-input" style={input}>
              {PRICE_BASIS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 1fr" }}>
            <Field label="Today's price ($)">
              <input required inputMode="decimal" value={form.current_price} onChange={set("current_price")} className="z-input" style={input} />
            </Field>
            <Field label={isRetailBasis ? "Original retail price ($)" : "Typical 90-day price ($)"}>
              <input required inputMode="decimal" value={form.typical_90d_price} onChange={set("typical_90d_price")} className="z-input" style={input} />
            </Field>
          </div>
          {discount !== null && (
            <p style={{ margin: 0, fontSize: 13.5, color: discount >= needed ? "var(--z-green)" : "var(--z-red, #b42318)" }}>
              {discount}% below {isRetailBasis ? "original retail" : "the typical price"} ({needed}% needed).
            </p>
          )}
          {fit && (
            <p style={{ margin: 0, fontSize: 13.5, color: fit.ok ? "var(--z-green)" : "var(--z-orange, #c2410c)" }}>
              {fit.text}
            </p>
          )}
          <Field label="Promo code (optional)">
            <input value={form.promo_code} onChange={set("promo_code")} className="z-input" style={input} />
          </Field>
          <Field label="Why you might want it" hint="One reason per line.">
            <textarea value={form.pros} onChange={set("pros")} className="z-input" style={{ ...input, minHeight: 70 }} />
          </Field>
          <Field label="Why you might skip it" hint="One reason per line. Be honest; it builds trust.">
            <textarea value={form.cons} onChange={set("cons")} className="z-input" style={{ ...input, minHeight: 70 }} />
          </Field>
          <Field label="Description" hint="First paragraph becomes the subhead. Separate paragraphs with a blank line.">
            <textarea value={form.vendor_description} onChange={set("vendor_description")} className="z-input" style={{ ...input, minHeight: 90 }} />
          </Field>
          <button type="submit" className="z-btn-orange" disabled={busy}>{busy ? "Checking…" : "Add to the queue"}</button>
        </form>
      )}
      {message && <p style={{ marginTop: 10 }}>{message}</p>}
    </div>
  );
}
