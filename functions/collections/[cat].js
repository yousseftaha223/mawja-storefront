/* GET /collections/<cat>  Server-rendered collection page (men, women, unisex, offers, best). */
import {
  absUrl, COLLECTION_TITLE, esc, egp, hostHeaders, inStock, layout, loadCatalog, minPrice,
  notFoundPage, organizationJsonLd, productsFor, SITE, websiteJsonLd,
} from "../_lib/seo.js";

const INTRO = {
  men: "عطور موجة الرجالي، بأحجام 10 و35 و55 مل، دفع كاش عند الاستلام وتوصيل لكل محافظات مصر.",
  women: "عطور موجة النسائي، بأحجام 10 و35 و55 مل، دفع كاش عند الاستلام وتوصيل لكل محافظات مصر.",
  unisex: "عطور موجة للجنسين، بأحجام 10 و35 و55 مل، دفع كاش عند الاستلام وتوصيل لكل محافظات مصر.",
  offers: "العطور اللي عليها عرض في موجة دلوقتي، بأحجام 10 و35 و55 مل.",
  best: "أكثر عطور موجة طلباً من عملائنا.",
};

export async function onRequestGet({ params, env, request }) {
  const cat = params.cat;
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate", ...hostHeaders(request.url) };
  if (!COLLECTION_TITLE[cat]) return new Response(notFoundPage(), { status: 404, headers });

  const catalog = await loadCatalog(env, request.url);
  const list = productsFor(cat, catalog);
  const label = COLLECTION_TITLE[cat];
  const canonical = absUrl("/collections/" + cat);

  const title = `${label} | عطور موجة MAWJA`;
  const description = INTRO[cat];

  const cards = list.map((p) => `<li class="card"><a href="/p/${esc(p.slug)}">
      <img src="/${esc(p.img)}" alt="${esc(p.name)} من موجة" width="600" height="600" loading="lazy">
      <b>${esc(p.name)}</b><span>${inStock(p) ? "من " + egp(minPrice(p)) : "غير متوفر حالياً"}</span></a></li>`).join("");

  const body = `
<nav class="bc" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> › <span>${esc(label)}</span></nav>
<h1>${esc(label)}</h1>
<p class="ref">${esc(description)}</p>
${list.length ? `<ul class="grid">${cards}</ul>` : `<p class="out">مفيش عطور في القسم ده دلوقتي.</p>`}
`;

  const jsonld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: label,
      url: canonical,
      inLanguage: "ar-EG",
      isPartOf: { "@id": SITE + "/#website" },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: list.length,
        itemListElement: list.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: absUrl("/p/" + p.slug),
          name: p.name,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: label, item: canonical },
      ],
    },
    organizationJsonLd(),
    websiteJsonLd(),
  ];

  return new Response(layout({ title, description, canonical, ogImage: list[0] && list[0].img ? absUrl("/" + list[0].img) : undefined, jsonld, body }), { headers });
}
