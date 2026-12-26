import { amazonProduct, SITE_RULES, TRACKERS } from "./rules";

function matches(name: string, patterns: readonly string[]): boolean {
  const text = name.toLowerCase();
  return patterns.some((item) => {
    const pattern = item.toLowerCase();
    return pattern.endsWith("*") ? text.startsWith(pattern.slice(0, -1)) : text === pattern;
  });
}

/** The decoded name of one "name=value". */
function nameOf(param: string): string {
  return [...new URLSearchParams(param).keys()][0] ?? "";
}

/** The same link without trackers, or undefined when the text is not a web link. */
export function cleanUrl(text: string, extraParams: readonly string[] = []): string | undefined {
  if (!URL.canParse(text)) return undefined;
  const url = new URL(text);
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;

  const product = amazonProduct(url);
  if (product) url.pathname = product.path;

  const siteParams = SITE_RULES.filter(
    (rule) => rule.host.test(url.hostname) && (rule.path?.test(url.pathname) ?? true),
  ).flatMap((rule) => rule.params);
  const removed = [...TRACKERS, ...siteParams, ...extraParams];

  // The query is cut by hand because URLSearchParams would rewrite what stays: "?a" -> "?a=".
  const params = url.search.slice(1).split("&");
  const kept = params.filter((param) => {
    const name = nameOf(param);
    return !matches(name, removed) && (!product || product.params.includes(name));
  });
  if (kept.length < params.length) url.search = kept.join("&");
  return url.href;
}

/** One name per line or separated by commas or spaces, without repeats: "?ref=home" -> "ref". */
export function parseParams(text: string): string[] {
  const params = new Map<string, string>();
  for (const item of text.split(/[\s,]+/)) {
    const name = item.replace(/^[?&]+/, "").replace(/=.*$/, "");
    // A "*" alone would remove everything.
    if (/[^*]/.test(name) && !params.has(name.toLowerCase())) params.set(name.toLowerCase(), name);
  }
  return [...params.values()];
}
