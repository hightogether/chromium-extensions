import { parseDomain } from "../lib/domains";
import type { Engine } from "../lib/engine";

/** The AI Overview container. Google repeats the id wherever it shows one. */
const AI_OVERVIEW = "#eKIzJc";
/** "People also ask", and each question in it. */
const QUESTIONS = "[data-initq]";
/** Google uses the same id for every ad or suggestion block mixed with the results. */
const MIXED_BLOCK = "#k04FTb";

export const google: Engine = {
  id: "google",
  hosts: ["www.google.com", "www.google.es"],
  ignores: (url) => url.searchParams.get("udm") === "50",

  hide: {
    hideAds: [
      // Top and bottom of the page.
      "#tads",
      "#tadsb",
      "#bottomads",
      // Text ads and products mixed with the results, and the product strip on top.
      `${MIXED_BLOCK}:has([data-text-ad], [data-pla])`,
      "[data-dsktp-pla-or-su]",
      "[data-text-ad]",
      "[data-pla]",
      // Images tab: single ads inside the grid, which closes the gap by itself.
      "[data-snf]:has(> * > [data-hb='isv'] a[href*='/aclk'])",
    ],
    hideAi: [
      // With its margin, when it sits between the results.
      `#rso > :has(> :only-child > ${AI_OVERVIEW})`,
      AI_OVERVIEW,
      // Related questions answered by AI: without the answer they would open empty.
      `${QUESTIONS} [data-q]:has(${AI_OVERVIEW})`,
    ],
    hideAiLinks: [
      "[role='navigation'] [role='listitem']:has(a[href*='udm=50'])",
      // Side bar with the AI Mode threads. Its settings button stays.
      "[data-lhsb='open']",
      "[data-lhsb='new']",
      // Button inside the search box.
      "#tsf button[jsname='B6rgad']",
    ],
    hideRelated: [
      `#rso > :has(> :only-child > :only-child > ${QUESTIONS})`,
      QUESTIONS,
      // "Find related products & services": its links carry this parameter.
      `${MIXED_BLOCK}:has(a[href*='mrq=1'])`,
      "#bres",
    ],
  },

  groups: [
    {
      setting: "hideAi",
      block: `#rso > :has(> :only-child > :only-child > ${QUESTIONS}), ${QUESTIONS}`,
      part: "[data-q]",
    },
  ],

  results: {
    item: "#rso [data-rpos]:has(a h3)",
    // Links go through an encrypted /goto address, so read the address shown above the title.
    host: (item) => parseDomain(item.querySelector("a:has(h3) cite")?.textContent ?? ""),
  },
};
