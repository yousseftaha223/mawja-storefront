/* Shared helpers for the crawlable pages (/p/<slug>, /collections/<cat>, /sitemap.xml).
   These pages are rendered on the server from the same catalog the shop reads (D1 "storefront"),
   so prices, sizes and availability always match the live shop. */

export const SITE = "https://mawjaa.store";
export const BRAND = "MAWJA";
export const WA = "https://wa.me/201279125006";
export const IG = "https://www.instagram.com/mawja_fragrances";

export const CAT_LABEL = { men: "عطور رجالي", women: "عطور نسائي", unisex: "عطور للجنسين" };
export const COLLECTION_TITLE = {
  men: "عطور رجالي",
  women: "عطور نسائي",
  unisex: "عطور للجنسين",
  offers: "العروض الحالية",
  best: "الأكثر مبيعاً",
};
export const SIZES = [10, 35, 55];

export function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function egp(n) {
  const v = Math.round(Number(n) || 0);
  return v.toLocaleString("en-US") + " ج.م";
}

/* Catalog: D1 first (the dashboard writes there), then the static snapshot in the repo. */
export async function loadCatalog(env, requestUrl) {
  let data = null;
  if (env && env.DB) {
    try {
      const row = await env.DB.prepare("SELECT v FROM kv WHERE k='storefront'").first();
      if (row && row.v) data = JSON.parse(row.v);
    } catch (e) { /* fall through */ }
  }
  if (!data && env && env.ASSETS) {
    try {
      const res = await env.ASSETS.fetch(new Request(new URL("/site-data/storefront.json", requestUrl)));
      if (res.ok) data = await res.json();
    } catch (e) { /* fall through */ }
  }
  return normalize(data);
}

function normalize(raw) {
  const d = raw && typeof raw === "object" ? raw : {};
  const products = (Array.isArray(d.products) ? d.products : [])
    .filter((p) => p && typeof p.slug === "string" && typeof p.name === "string" && p.prices)
    .map((p) => {
      const prices = {};
      const available = {};
      for (const s of SIZES) {
        const v = p.prices[String(s)] || p.prices[s];
        if (v && typeof v.now === "number") {
          const avail = !(p.available && (p.available[String(s)] === false || p.available[s] === false));
          prices[s] = { now: v.now, before: typeof v.before === "number" && v.before > v.now ? v.before : null, available: avail };
          available[s] = avail;
        }
      }
      return {
        slug: p.slug,
        name: p.name,
        ref: typeof p.ref === "string" ? p.ref.trim() : "",
        cat: ["men", "women", "unisex"].includes(p.cat) ? p.cat : "men",
        cats: Array.isArray(p.cats) ? p.cats.filter((c) => ["men", "women", "unisex"].includes(c)) : [],
        img: typeof p.img === "string" ? p.img : "",
        img2: typeof p.img2 === "string" ? p.img2 : (typeof p.img === "string" ? p.img : ""),
        notesAr: typeof p.notesAr === "string" ? p.notesAr.trim() : "",
        featured: p.featured === true,
        prices,
        available,
      };
    });
  return {
    products,
    offers: Array.isArray(d.offers) ? d.offers : [],
    shipping: Array.isArray(d.shipping) ? d.shipping : [],
    updatedAt: typeof d.updatedAt === "string" ? d.updatedAt : "",
  };
}

export const inCat = (p, c) => p.cat === c || (Array.isArray(p.cats) && p.cats.includes(c));
export const sizesOf = (p) => SIZES.filter((s) => p.prices[s]);
export const inStock = (p) => sizesOf(p).some((s) => p.prices[s].available);
const pricedSizes = (p) => {
  const avail = sizesOf(p).filter((s) => p.prices[s].available);
  return avail.length ? avail : sizesOf(p);
};
export const minPrice = (p) => Math.min(...pricedSizes(p).map((s) => p.prices[s].now));
export const maxPrice = (p) => Math.max(...pricedSizes(p).map((s) => p.prices[s].now));

export function productsFor(cat, catalog) {
  if (cat === "offers") {
    const set = new Set(catalog.offers);
    return catalog.products.filter((p) => set.has(p.slug));
  }
  if (cat === "best") return catalog.products.filter((p) => p.featured);
  return catalog.products.filter((p) => inCat(p, cat));
}


/* Preview deployments must never be indexed next to the live shop. */
export function hostHeaders(requestUrl) {
  const host = new URL(requestUrl).hostname;
  return host === "mawjaa.store" || host === "www.mawjaa.store" ? {} : { "X-Robots-Tag": "noindex, nofollow" };
}

/* Ingredient/notes copy the user has disputed and has not yet corrected.
   Hunter: on 30 Nov 2026 he said the vanilla/praline/spice wording is wrong ("في برتقال وسب وفانيلة") and did not give the
   exact corrected notes, so the Hunter page and its generated metadata carry no note wording until he does.
   The catalog entry itself is left untouched. */
const NOTES_DISPUTED = { hunter: true };

export function notesFor(p) {
  if (!p || NOTES_DISPUTED[p.slug]) return "";
  return p.notesAr || "";
}

export function absUrl(path) {
  return SITE + path;
}

const CSS = `
:root{--ocean:#062F43;--ocean2:#0A3E52;--sand:#E7D5BB;--ivory:#F5F1EA;--teal:#0C6F70;--line:rgba(231,213,187,.2)}
*{box-sizing:border-box}
body{margin:0;background:var(--ocean);color:var(--sand);font-family:"Noto Sans Arabic","DM Sans",system-ui,sans-serif;line-height:1.8;font-size:17px}
a{color:inherit;text-decoration:none}
img{display:block;max-width:100%}
.hdr{padding:16px 20px;border-bottom:1px solid var(--line);text-align:center}
.hdr img{height:28px;width:auto;margin:0 auto}
.wrap{max-width:980px;margin:0 auto;padding:0 20px}
main{padding:22px 0 60px}
.bc{font-size:14px;color:rgba(231,213,187,.75);margin:0 0 18px}
.bc a{text-decoration:underline}
.kick{font-size:12px;letter-spacing:.18em;color:rgba(231,213,187,.7);margin:0 0 6px}
h1{font-size:30px;line-height:1.35;margin:0 0 6px;color:var(--ivory);font-weight:600}
h2{font-size:21px;margin:34px 0 12px;color:var(--ivory);font-weight:600}
.ref{color:rgba(231,213,187,.8);margin:0 0 18px;font-size:15px}
.p{display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:start}
.gal img{border-radius:6px;background:#0d3b50;width:100%;height:auto}
@media (min-width:761px){.gal{max-width:480px}}
.gal img+img{margin-top:10px}
.prices{width:100%;border-collapse:collapse;margin:0 0 18px;font-size:16px}
.prices th,.prices td{text-align:right;padding:9px 0;border-bottom:1px solid var(--line)}
.prices th{font-weight:500;color:rgba(231,213,187,.85)}
.prices .was{color:rgba(231,213,187,.55);text-decoration:line-through;font-size:14px;margin-inline-start:6px}
.prices .off{color:#F5F1EA;font-size:13px;background:rgba(12,111,112,.55);padding:1px 7px;border-radius:3px;margin-inline-start:6px}
.cta{display:block;text-align:center;background:var(--ivory);color:var(--ocean);padding:14px 18px;border-radius:4px;font-weight:600;margin:0 0 10px}
.cta2{display:block;text-align:center;border:1px solid var(--sand);padding:12px 18px;border-radius:4px;margin:0 0 18px}
.facts{list-style:none;padding:0;margin:0;font-size:15px;color:rgba(231,213,187,.85)}
.facts li{padding:6px 0;border-bottom:1px solid var(--line)}
.notes p{margin:0 0 12px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;list-style:none;padding:0;margin:0}
.card a{display:block}
.card img{width:100%;height:auto;border-radius:6px;background:#0d3b50}
.card b{display:block;margin-top:8px;font-weight:600;color:var(--ivory);font-size:16px}
.card span{font-size:14px;color:rgba(231,213,187,.8)}
.out{background:rgba(255,255,255,.06);padding:10px 12px;border-radius:4px;margin:0 0 16px;font-size:15px}
footer{border-top:1px solid var(--line);padding:24px 20px;font-size:14px;color:rgba(231,213,187,.8)}
footer a{text-decoration:underline;margin-inline-end:14px}
@media (max-width:760px){
  .p{grid-template-columns:1fr;gap:18px}
  h1{font-size:25px}
  .grid{grid-template-columns:repeat(2,1fr)}
}
`;

export function layout({ title, description, canonical, ogImage, ogType = "website", jsonld = [], body }) {
  const ld = jsonld.filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join("\n");
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#062F43">
<meta property="og:type" content="${esc(ogType)}">
<meta property="og:site_name" content="MAWJA">
<meta property="og:locale" content="ar_EG">
<meta property="og:locale:alternate" content="en_US">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage || SITE + "/brand/og-image.png")}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico?v=3" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/brand/favicon-32.png?v=3">
<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png?v=3">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@500&family=Noto+Sans+Arabic:wght@400;600&display=swap" rel="stylesheet">
<style>${CSS}</style>
${ld}
</head>
<body>
<header class="hdr"><a href="/" aria-label="موجة MAWJA"><img src="/brand/mawja-logo-beige.png" alt="MAWJA موجة" width="988" height="155"></a></header>
<main><div class="wrap">
${body}
</div></main>
<footer><div class="wrap">
<a href="/">المتجر</a><a href="/collections/men">رجالي</a><a href="/collections/women">نسائي</a><a href="/collections/unisex">للجنسين</a><a href="/collections/offers">العروض</a><a href="/collections/best">الأكثر مبيعاً</a><a href="/policy">الشحن والاسترجاع</a><a href="${WA}" target="_blank" rel="noopener noreferrer">واتساب</a><a href="${IG}" target="_blank" rel="noopener noreferrer">إنستجرام</a>
<p>© 2026 Mawja Fragrances</p>
</div></footer>
</body>
</html>`;
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": SITE + "/#organization",
    name: "Mawja Fragrances",
    alternateName: ["MAWJA", "موجة", "موچة"],
    url: SITE + "/",
    logo: SITE + "/brand/mawja-logo.png",
    image: SITE + "/brand/og-image.png",
    sameAs: [IG, "https://www.tiktok.com/@mawja_fragrances"],
    contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", telephone: "+20 127 912 5006", areaServed: "EG", availableLanguage: ["ar", "en"] }],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": SITE + "/#website",
    name: "MAWJA موجة",
    url: SITE + "/",
    inLanguage: "ar-EG",
    publisher: { "@id": SITE + "/#organization" },
  };
}

export function notFoundPage() {
  return layout({
    title: "الصفحة مش موجودة | موجة MAWJA",
    description: "الصفحة اللي بتدور عليها مش موجودة. ارجع لمجموعة عطور موجة.",
    canonical: SITE + "/",
    body: `<h1>الصفحة مش موجودة</h1><p>يمكن الرابط قديم أو المنتج اتشال. <a href="/" style="text-decoration:underline">ارجع لمجموعة موجة</a>.</p>`,
  });
}
