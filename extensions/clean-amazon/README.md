# clean-amazon

Only real products on Amazon: no sponsored items, no AI and no distractions.

> Checked on saved pages of amazon.es, not on the live site yet: see "Not confirmed" below.

Build it with `npm run build -- clean-amazon` and load `dist/clean-amazon`
(see the [main README](../../README.md)).

## Settings

The popup has a main switch, one switch per setting and how many blocks are hidden on the current
page. Changes apply at once and are saved in `chrome.storage.sync`.

| Setting | Default | What it does |
| --- | --- | --- |
| Sponsored products | on | Hides them in search and categories. The normal result of the same product stays |
| Sponsored brands | on | Hides banners, carousels and videos, the ads under the filters and the ad tiles of the home page |
| Ads around a product | on | Hides sponsored carousels, banners and videos in product pages, and the sponsored carousel of the cart |
| AI assistant and summaries | on | Hides the assistant (Rufus, shown as Alexa), its suggested questions and the AI summary of the reviews. Customer reviews stay |
| Recommendations | off | Hides "Bought together" and similar carousels in product pages, the cart and categories, and the history above the footer |
| Prime, card and credit offers | off | Hides the message in the header menu and Amazon's own banners in product pages and the cart. Delivery details stay |
| Simple home page | off | Leaves only the header and its search box |
| Clean product links | off | Leaves `/dp/ID` with the chosen variant and seller |
| Review mode | off | Fades and outlines what would be hidden, to spot mistakes |
| Never show these brands | empty | One per line. Hides search and category products whose title starts with one |

## Where things are

- `src/lib/selectors.ts`: **every selector, grouped by setting. When Amazon changes, fix it here.**
- `src/lib/hider.ts`: applies the settings to the page and counts what is hidden.
- `src/lib/brands.ts`: reads the list of brands and compares it with a title.
- `src/lib/stylesheet.ts`: turns the selectors into CSS, for both hiding and review mode.
- `src/lib/settings.ts`: the list of settings and their defaults.
- `src/features/cleanLinks.ts`: the product addresses.

## Add a country

Add its address to `matches` in `manifest.json`. It is the only place with domains.

## Decisions

- Hiding a real product is worse than missing an ad, so every selector needs a mark that only the
  ad has. No selector depends on visible text, so the language does not matter.
- Everything is CSS injected at `document_start`, so nothing flashes and late blocks are covered.
  JavaScript only handles the brands.
- Amazon has no field with the brand, so only the start of the title counts. "Case for Sony" is not
  a Sony product, and "Soundcore by Anker" is found as Soundcore, not as Anker.
- Sign-in, checkout, order and account pages are left out with `exclude_globs`, which do not depend
  on the country.
- Links are cleaned when they are clicked or focused, so the page is not watched for them.
- The page is only observed if there are blocked brands or the popup is open.
- The switches are also cached in `localStorage` for the first paint. The brands are not, because
  Amazon could read them there.

- "Highlights" in product pages stays. Amazon says it is a summary of the product details, but does
  not label it as AI.

## Not confirmed

The selectors come from saved pages of amazon.es: home, three searches, a category, the cart and two
product pages, one with colors and one with sizes. Still to check:

- The real pages of amazon.com, and the live site: changing filters or pages without reloading,
  blocks that load late, and clean links while choosing a variant.
- Card and credit offers in product pages: none was shown, so they have no selector.
- The assistant was only seen closed. If it was left docked, Amazon may keep its space at the side.
- Home page: whether the grid closes the gap left by an ad tile, because that page was saved
  without its styles.
