// www.maynor.wiki -> https://maynor.wiki (301, keep path and query).
// Every other host is served by the static assets binding, so public/_headers still applies.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.toLowerCase() === "www.maynor.wiki") {
      const target = new URL(url.pathname + url.search, "https://maynor.wiki");
      return new Response(null, {
        status: 301,
        headers: {
          Location: target.toString(),
          "Cache-Control": "public, max-age=3600",
        },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
