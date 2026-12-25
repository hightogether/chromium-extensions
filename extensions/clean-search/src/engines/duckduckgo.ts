import { parseDomain } from "../lib/domains";
import type { Engine } from "../lib/engine";

/** Name DuckDuckGo gives to Search Assist, its AI answer. */
const ASSIST = "[data-react-module-id='wikinlp']";

export const duckduckgo: Engine = {
  id: "duckduckgo",
  hosts: ["duckduckgo.com"],
  ignores: (url) => url.searchParams.get("ia") === "chat",

  hide: {
    hideAds: [
      // The four kinds of block that DuckDuckGo's own code treats as ads.
      "[data-layout='ad']",
      "[data-layout='products']",
      "[data-layout='products_middle']",
      "[data-layout='auto_ads']",
      "li:has(> article[data-testid='ad'])",
    ],
    hideAi: [
      `li:has(${ASSIST})`,
      ASSIST,
      // Follow-up questions of Search Assist, in the side column.
      "[data-layout='explore_more']",
    ],
    hideAiLinks: [
      // Search Assist and Duck.ai tabs. The "More" menu is a list item too, so skip outer ones.
      "[data-testid='duckbar'] li:has(a[href*='ia=chat'], [data-assist-icon-trigger]):not(:has(li))",
      // Side menu.
      "li:has(> a[href^='https://duck.ai'])",
    ],
    hideRelated: ["[data-layout='related_searches']", "[data-layout='related_qna']"],
  },

  results: {
    item: "[data-layout='organic']",
    host: (item) => parseDomain(item.querySelector<HTMLAnchorElement>("a[data-testid='result-title-a']")?.href ?? ""),
  },
};
