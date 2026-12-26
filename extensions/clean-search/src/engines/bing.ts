import { parseDomain } from "../lib/domains";
import type { Engine } from "../lib/engine";

/** Parts that only exist in text written by AI. Bing uses the same frame for real excerpts. */
const AI_PARTS = ".gs_aidisc, .cs_overview_text, .cht_root";

/** Links go through /ck/a, with the real address in base64 after "a1". */
function decodeLink(link: string | undefined): string | undefined {
  if (!link) return undefined;
  try {
    const encoded = new URL(link).searchParams.get("u");
    if (!encoded?.startsWith("a1")) return undefined;
    return atob(encoded.slice(2).replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    return undefined;
  }
}

export const bing: Engine = {
  id: "bing",
  hosts: ["www.bing.com"],

  hide: {
    hideAds: [
      // Text and product ads: top, middle and bottom.
      "li.b_ad",
      // Right column.
      "#b_topw_rrat:has(.b_ad)",
      // Product strip on top. Other searches use the same place for real content.
      "#b_pole:has(.b_PolePAContainer, .b_adPATitleBlock)",
      // "Hide sponsored results" button.
      "#b_wt_adepd",
    ],
    hideAi: [`li.b_ans:has(${AI_PARTS})`],
    hideAiLinks: [".b_scopebar li:has(> a[href*='/copilotsearch'])"],
    hideRelated: [
      "li.b_ans:has(.rqnaContainerwithfeedback)",
      "li.b_ans:has(#brsv3)",
      "li.b_ans:has(> .richrswrapper)",
    ],
  },

  results: {
    item: "#b_results > li.b_algo",
    host: (item) =>
      parseDomain(
        decodeLink(item.querySelector<HTMLAnchorElement>("h2 a")?.href) ?? item.querySelector("cite")?.textContent ?? "",
      ),
  },
};
