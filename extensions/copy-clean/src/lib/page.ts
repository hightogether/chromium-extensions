import { cleanUrl } from "./clean";

export interface Page {
  link: string;
  title: string;
  /** Whether the link is different from the address of the tab. */
  changed: boolean;
}

function simplifyAddress(address: string): string {
  const short = address.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
  try {
    return decodeURI(short);
  } catch {
    return short;
  }
}

/** Chrome shows the address of pages without a title, which would bring the trackers back. */
function readTitle(title: string, address: string): string {
  return simplifyAddress(title) === simplifyAddress(address) ? "" : title;
}

/** Undefined on pages without a web link, such as chrome:// ones. */
export function readPage(tab: chrome.tabs.Tab | undefined, extraParams: readonly string[]): Page | undefined {
  if (!tab?.url) return undefined;
  const link = cleanUrl(tab.url, extraParams);
  if (!link) return undefined;
  return { link, title: readTitle(tab.title ?? "", tab.url), changed: link !== tab.url };
}
