import type { HideSetting } from "./settings";

/**
 * Every Amazon selector, grouped by setting. When Amazon changes, this is the file to fix.
 *
 * Only add selectors checked on a real page. Hiding a real product is worse than missing an ad,
 * so each one needs a mark that only the ad, the AI block or the carousel has.
 *
 * TODO: still empty, because no real page has been inspected yet.
 */
export const HIDE: Record<HideSetting, readonly string[]> = {
  hideSponsoredProducts: [],
  hideSponsoredBrands: [],
  hideSponsoredBlocks: [],
  hideAi: [],
  hideRecommendations: [],
  hidePromos: [],
  hideHomeFeed: [],
};
