/* GET /p/<slug>  Server-rendered product page, Arabic, from the live catalog.
   The page is the crawlable/product-snippet version of the product; the buy flow stays in the shop (/ #product-<slug>). */
import {
  absUrl, BRAND, CAT_LABEL, esc, egp, hostHeaders, inStock, layout, loadCatalog, maxPrice, minPrice,
  notFoundPage, notesFor, organizationJsonLd, productsFor, sizesOf, SITE, WA, websiteJsonLd,
} from "../_lib/seo.js";

const CAT_SINGLE = { men: "عطر رجالي", women: "عطر نسائي", unisex: "عطر للجنسين" };

export async function onRequestGet({ params, env, request }) {
  const catalog = await loadCatalog(env, request.url);
  const p = catalog.products.find((x) => x.slug === params.slug);
  const headers = { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate", ...hostHeaders(request.url) };
  if (!p) return new Response(notFoundPage(), { status: 404, headers });

  const sizes = sizesOf(p);
  const stock = inStock(p);
  const lo = minPrice(p);
  const hi = maxPrice(p);
  const catPath = "/collections/" + p.cat;
  const canonical = absUrl("/p/" + p.slug);
  const img = p.img ? absUrl("/" + p.img.replace(/^\//, "")) : SITE + "/brand/og-image.png";
  const img2 = p.img2 ? absUrl("/" + p.img2.replace(/^\//, "")) : img;
  const catLabel = CAT_LABEL[p.cat] || "عطور";

  const title = `${p.name} | ${CAT_SINGLE[p.cat] || "عطر"} من موجة MAWJA`;
  const notes = notesFor(p);
  const notesShort = notes ? notes.replace(/\s+/g, " ").slice(0, 110).trim() : "";
  const baseDesc = `${p.name} من موجة MAWJA — أحجام ${sizes.map((s) => s + " مل").join(" و")}، من ${egp(lo)}، دفع كاش عند الاستلام وتوصيل لكل محافظات مصر.`;
  const room = 158 - baseDesc.length - 1;
  const description = baseDesc + (notesShort && room > 25 ? " " + (notesShort.length > room ? notesShort.slice(0, room - 1).trim() + "…" : notesShort) : "");

  const priceRows = sizes.map((s) => {
    const v = p.prices[s];
    const off = v.before ? Math.round((1 - v.now / v.before) * 100) : 0;
    return `<tr>
      <th scope="row">${s} مل</th>
      <td>${v.available ? egp(v.now) : "غير متوفر"}${
        v.available && v.before ? `<span class="was">${egp(v.before)}</span>${off > 0 ? `<span class="off">-${off}%</span>` : ""}` : ""
      }</td>
    </tr>`;
  }).join("");

  const related = productsFor(p.cat, catalog).filter((x) => x.slug !== p.slug).slice(0, 4);
  const relatedHtml = related.length
    ? `<h2>عطور تانية من ${esc(catLabel)}</h2>
       <ul class="grid">${related.map((r) => `<li class="card"><a href="/p/${esc(r.slug)}"><img src="/${esc(r.img)}" alt="${esc(r.name)} من موجة" width="600" height="600" loading="lazy"><b>${esc(r.name)}</b><span>من ${egp(minPrice(r))}</span></a></li>`).join("")}</ul>`
    : "";

  const waText = encodeURIComponent(`عايز أطلب ${p.name} من موجة`);
  const body = `
<nav class="bc" aria-label="مسار الصفحة"><a href="/">الرئيسية</a> › <a href="${catPath}">${esc(catLabel)}</a> › <span>${esc(p.name)}</span></nav>
<article class="p">
  <div class="gal">
    ${p.img ? `<img src="/${esc(p.img)}" alt="${esc(p.name)} — ${esc(catLabel)} من موجة MAWJA" width="1000" height="1000" fetchpriority="high">` : ""}
    ${p.img2 && p.img2 !== p.img ? `<img src="/${esc(p.img2)}" alt="${esc(p.name)} — صورة تانية للعطر" width="1000" height="1000" loading="lazy">` : ""}
  </div>
  <div class="info">
    <p class="kick">${BRAND} · ${esc(catLabel)}</p>
    <h1>${esc(p.name)}</h1>
    ${p.ref ? `<p class="ref">مستوحى من ${esc(p.ref)}</p>` : ""}
    ${stock ? "" : `<p class="out">كل المقاسات غير متوفرة حالياً. تقدر تسأل عن التوفر على واتساب.</p>`}
    <table class="prices"><caption class="kick">الأسعار</caption><tbody>${priceRows}</tbody></table>
    <a class="cta" href="/#product-${esc(p.slug)}">اطلب من الموقع</a>
    <a class="cta2" href="${WA}?text=${waText}" target="_blank" rel="noopener noreferrer">اطلب على واتساب</a>
    <ul class="facts">
      <li>التوصيل من 2 لـ 5 أيام لكل محافظات مصر</li>
      <li>الدفع كاش عند الاستلام</li>
      <li>شحن مجاني للطلبات من 900 ج.م وأكثر</li>
      <li>الأسعار المعروضة نهائية</li>
    </ul>
    ${notes ? `<section class="notes"><h2>عن العطر</h2><p>${esc(notes)}</p></section>` : ""}
  </div>
</article>
${relatedHtml}
`;

  const jsonld = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      image: [img, img2],
      description: notes || `${p.name} — ${catLabel} من موجة MAWJA بأحجام ${sizes.join(" و ")} مل.`,
      brand: { "@type": "Brand", name: BRAND },
      sku: p.slug,
      category: catLabel,
      url: canonical,
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "EGP",
        lowPrice: lo,
        highPrice: hi,
        offerCount: sizes.length,
        availability: stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: canonical,
        seller: { "@id": SITE + "/#organization" },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: catLabel, item: absUrl(catPath) },
        { "@type": "ListItem", position: 3, name: p.name, item: canonical },
      ],
    },
    organizationJsonLd(),
    websiteJsonLd(),
  ];

  return new Response(layout({ title, description, canonical, ogImage: img, ogType: "product", jsonld, body }), { headers });
}
