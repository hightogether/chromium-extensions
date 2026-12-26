import type { HideSetting } from "./settings";

/**
 * Every Amazon selector, grouped by setting. When Amazon changes, this is the file to fix.
 *
 * Only add selectors checked on a real page. Hiding a real product is worse than missing an ad,
 * so each one needs a mark that only the ad, the AI block or the carousel has.
 */

/** Blocks between the search results. Real products are never `.s-widget`. */
const SEARCH_BLOCK = ".s-main-slot > .s-widget";
/** A row of a category page that holds the widget with this name, and nothing else. */
const categoryRow = (name: string) => `.apb-default-slot:has(> [cel_widget_id^="${name}"]:only-child)`;
/** The home page is the only one with this block. The rest are looked up next to it. */
const HOME = "#a-page:has(> #gwm-Deck)";

export const HIDE: Record<HideSetting, readonly string[]> = {
  hideSponsoredProducts: [
    // Amazon marks the ad, not the product, so the normal result of the same product stays.
    '[data-component-type="s-search-result"].AdHolder',
    '[data-component-type="s-search-result"]:has(.puis-sponsored-label-text)',
    categoryRow("sp-desktop-carousel"),
  ],

  hideSponsoredBrands: [
    // Carousels whose label covers the whole block ("TW").
    `${SEARCH_BLOCK}:has([data-spt-ad-label-scope="TW"] .s-widget-sponsored-label-text)`,
    // Brand banners and videos.
    `${SEARCH_BLOCK}:has([data-ad-creative-list], [data-is-sponsored-label-active="true"], [data-video-type="sponsored"])`,
    `${SEARCH_BLOCK}:has(.featured-brand-disclaimer-label)`,
    // Top and bottom banners, and the ads under the filters.
    ".s-result-item.s-widget.AdHolder",
    ".s-left-ads-item:has(.AdHolder)",
    categoryRow("multi-brand-creative"),
    // Home: the tiles of the top grid that are ads.
    '#gwm-dashboard > .gwm-tile:has(.ape-placement [data-is-sponsored-label-active="true"])',
  ],

  hideSponsoredBlocks: [
    '[cel_widget_id^="sp-cart-desktop-carousel"]',
    // Product page: carousels, brand banners and videos, and the banners around the details.
    '#dp [cel_widget_id^="desktop-dp-sims"]:has([class*="_sponsored_label"])',
    '#dp [id^="sims-"][id*="_feature_div"] > [cel_widget_id]:has([data-is-sponsored-label-active="true"])',
    '#dp .ape-placement:has([id^="ad-feedback-text"])',
  ],

  // The assistant is called Rufus in the code and Alexa on the page. It only shows when signed in.
  hideAi: [
    // Button in the header menu, its panel, and the "ask" button over the selected text.
    "#nav-rufus-disco",
    "#nav-flyout-rufus",
    "#rufus-ask-rufus-tooltip",
    // Product page: suggested questions next to the images and above the reviews.
    "#nile-inline_feature_div",
    "#nile-inline-btf_feature_div",
    // "Customers say". The reviews, their photos and the stars are in other blocks.
    '[data-testid="dp-reviews-btf-review-highlights-placement"]:has([data-testid="ai-disclaimer"])',
  ],

  hideRecommendations: [
    // Product page: bought together, and what other customers bought or saw.
    '#dp [cel_widget_id^="p13n-desktop-sims-fbt"]',
    '#dp [cel_widget_id^="p13n-desktop-carousel"]',
    // Cart: the list under the checkout button.
    "#sc-rec-right",
    categoryRow("handsfree-browse_OctopusRecommendForYouAsin"),
    // History and suggestions above the footer, on every page.
    "#rhf",
  ],

  hidePromos: [
    // Message at the right of the header menu.
    "#nav-swmslot > *",
    // Cart: banner above the list and Prime offer. The delivery message is in another block.
    "#sc-new-upsell",
    "#sc-primeupsell-widget",
    // Product page: Amazon's own banners, above the product and under its details.
    '#dp [cel_widget_id^="universal-detail-ilm-card"]',
    '#dp [cel_widget_id^="universal-hero-quick-promo"]',
  ],

  hideHomeFeed: [`${HOME} > #gwm-Deck`, `${HOME} > #rhf`, `${HOME} > #navFooter`],
};

/** How to read the products of search and category pages, for the list of brands. */
export const PRODUCTS = {
  /** One product, with everything that should go away with it. */
  item: '[data-component-type="s-search-result"], [cel_widget_id^="octopus-search-result-card"] [data-normaliseheight] > div',
  title: '[data-cy="title-recipe"] h2',
};
