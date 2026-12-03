// Fire-and-forget usage counts (see api/track.js and the oikos_track RPC).
// Aggregates only — event, page, day. Nothing about the person.
//
// sendBeacon survives the page unloading, which matters for outbound clicks
// and exports that navigate away; fetch keepalive is the fallback.
// Only production traffic is counted. Vercel previews and localhost share the
// same live table, so without this every preview check and local test would be
// recorded as a real visitor.
const PRODUCTION_HOSTS = new Set(['www.oikosmap.com', 'oikosmap.com']);

// Automated browsers run the page's JavaScript too: Googlebot and Bingbot
// render it, and so do Lighthouse and headless QA. Each fired article_view as a
// "reader", so a speed audit or a crawl looked like traffic.
// Not a bare "bot": that also matches real phones (the CUBOT brand).
const AUTOMATED =
  /\bbot\b|bot\/|bot;|\+http|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|googleother|gptbot|claudebot|perplexity|bytespider|petalbot|yandex|baiduspider|applebot|ahrefs|semrush/i;

function isAutomated() {
  try {
    if (navigator.webdriver === true || AUTOMATED.test(navigator.userAgent || '')) return true;
    // Search engines render pages in windows thousands of pixels tall and do
    // not identify themselves as a webdriver. No person's screen is this tall.
    return window.innerHeight > 2400;
  } catch {
    return false;
  }
}

export function track(event, path = window.location.pathname) {
  if (!PRODUCTION_HOSTS.has(window.location.hostname) || isAutomated()) return;
  try {
    const payload = JSON.stringify({ event, path: String(path).slice(0, 200) });
    if (navigator.sendBeacon) {
      const ok = navigator.sendBeacon('/api/track', new Blob([payload], { type: 'application/json' }));
      if (ok) return;
    }
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Measurement must never break the page.
  }
}

// Counts clicks on links leaving the site, by destination host, plus downloads of
// the printable template (by the page they came from) — this is how
// you can see which network sites the Oikos Map actually sends people to.
export function trackOutboundClicks() {
  document.addEventListener(
    'click',
    (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      // Share buttons count themselves as share_article; skip them here so
      // outbound stays a clean measure of visits to other sites.
      if (!link || link.hasAttribute('data-no-outbound')) return;
      let url;
      try {
        url = new URL(link.href, window.location.href);
      } catch {
        return;
      }
      if (!/^https?:$/.test(url.protocol)) return;
      // The printable PDF is the one same-site link worth counting: which page
      // the download came from shows what is sending people to it.
      if (url.host === window.location.host) {
        if (url.pathname.startsWith('/downloads/')) track('download_template');
        // Any link into the builder, counted against the page it was clicked on,
        // so we can see which articles actually send people to make a map.
        else if (url.hash === '#builder') track('builder_cta');
        return;
      }
      track('outbound', url.host.replace(/^www\./, ''));
    },
    { capture: true, passive: true },
  );
}
