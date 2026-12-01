/* GET /sitemap.xml  Built from the live catalog so every product page is listed. */
import { SITE, hostHeaders, loadCatalog } from "./_lib/seo.js";

export async function onRequestGet({ env, request }) {
  const catalog = await loadCatalog(env, request.url);
  const lastmod = catalog.updatedAt ? String(catalog.updatedAt).slice(0, 10) : "";
  const urls = [
    { loc: SITE + "/", priority: "1.0", changefreq: "daily" },
    { loc: SITE + "/collections/best", priority: "0.9", changefreq: "weekly" },
    { loc: SITE + "/collections/offers", priority: "0.9", changefreq: "weekly" },
    { loc: SITE + "/collections/men", priority: "0.8", changefreq: "weekly" },
    { loc: SITE + "/collections/women", priority: "0.8", changefreq: "weekly" },
    { loc: SITE + "/collections/unisex", priority: "0.7", changefreq: "weekly" },
    { loc: SITE + "/policy", priority: "0.4", changefreq: "monthly" },
    ...catalog.products.map((p) => ({ loc: SITE + "/p/" + p.slug, priority: "0.8", changefreq: "weekly" })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join("\n")}
</urlset>
`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate", ...hostHeaders(request.url) },
  });
}
