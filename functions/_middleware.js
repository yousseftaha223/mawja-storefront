/* Preview protection: every deployment that is not the live domain answers with noindex,
   so preview URLs (branch aliases, *.pages.dev) can never be indexed next to mawjaa.store. */
const LIVE_HOSTS = new Set(["mawjaa.store", "www.mawjaa.store"]);

export async function onRequest(context) {
  const res = await context.next();
  const host = new URL(context.request.url).hostname;
  if (LIVE_HOSTS.has(host)) return res;
  const headers = new Headers(res.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
