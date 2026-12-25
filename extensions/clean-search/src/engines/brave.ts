import { parseDomain } from "../lib/domains";
import type { Engine } from "../lib/engine";

export const brave: Engine = {
  id: "brave",
  hosts: ["search.brave.com"],

  hide: {
    hideAds: [
      // Text ads.
      ".snippet[data-type='ad']",
      // Product ads: single cards that carry the data of their campaign.
      "[data-creative-instance-id]",
    ],
    hideAi: ["#llm-snippet"],
    hideAiLinks: [
      "#primary-tabs li:has(> a[href^='/ask'])",
      // Button inside the search box.
      "#submit-llm-button",
    ],
    hideRelated: ["#faq", "#related-queries"],
  },

  results: {
    item: ".snippet[data-type='web']",
    host: (item) => parseDomain(item.querySelector<HTMLAnchorElement>("a[href^='http']")?.href ?? ""),
  },
};
