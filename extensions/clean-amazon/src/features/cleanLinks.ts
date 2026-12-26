/** The product ID, after an optional language and title: /-/en/Some-Title/dp/B000000000/ref=... */
const PRODUCT_PATH = /^(\/-\/[a-z]{2}(?:-[a-z]{2})?)?(?:\/[^/]+)?\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/ref=[^/]*)?\/?$/i;
/** Chosen variant (th, psc), seller (smid, m) and the open list of sellers (aod). */
const KEPT_PARAMS = ["th", "psc", "smid", "m", "aod"];

/** The same product address without tracking, or undefined when it is not a product page. */
export function cleanProductUrl(address: string): string | undefined {
  const url = new URL(address);
  const match = PRODUCT_PATH.exec(url.pathname);
  if (!match) return undefined;
  const [, language = "", id] = match;

  const params = new URLSearchParams();
  for (const name of KEPT_PARAMS) {
    const value = url.searchParams.get(name);
    if (value !== null) params.set(name, value);
  }
  const query = params.size > 0 ? `?${params}` : "";
  return `${url.origin}${language}/dp/${id}${query}${url.hash}`;
}

function cleanAddressBar(): void {
  const clean = cleanProductUrl(location.href);
  if (clean && clean !== location.href) history.replaceState(history.state, "", clean);
}

/** Links are cleaned when they are about to be used, so the page does not have to be watched. */
function cleanLink(event: Event): void {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || link.origin !== location.origin) return;
  const clean = cleanProductUrl(link.href);
  if (clean && clean !== link.href) link.href = clean;
}

const LINK_EVENTS = ["pointerdown", "focusin"] as const;

/** Safe to call as often as needed. */
export function syncCleanLinks(active: boolean): void {
  if (active) cleanAddressBar();
  for (const name of LINK_EVENTS) {
    if (active) document.addEventListener(name, cleanLink, true);
    else document.removeEventListener(name, cleanLink, true);
  }
}
