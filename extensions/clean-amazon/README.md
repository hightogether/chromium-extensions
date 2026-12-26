# clean-amazon

Only real products on Amazon: no sponsored items, no AI and no distractions.

> **Work in progress: it does not hide anything yet.** Every list in `src/lib/selectors.ts` is
> empty until its selectors are checked on real Amazon pages.

Build it with `npm run build -- clean-amazon` and load `dist/clean-amazon`
(see the [main README](../../README.md)).

## Settings

The popup has a main switch, one switch per setting and how many blocks are hidden on the current
page. Changes apply at once and are saved in `chrome.storage.sync`.

| Setting | Default | Status | What it does |
| --- | --- | --- | --- |
| Sponsored products | on | needs selectors | Hides them in search and categories |
| Sponsored brands | on | needs selectors | Hides banners, carousels and videos |
| Ads around a product | on | needs selectors | Hides sponsored blocks in product pages and the cart |
| AI assistant and summaries | on | needs selectors | Customer reviews stay |
| Recommendations | off | needs selectors | Hides "Bought together", history and similar carousels |
| Prime, card and credit offers | off | needs selectors | Delivery details stay |
| Simple home page | off | needs selectors | Leaves only the header and its search box |
| Clean product links | off | not tried on Amazon | Leaves `/dp/ID` with the chosen variant and seller |
| Review mode | off | needs selectors | Fades and outlines what would be hidden |

Still to do: the list of brands to never show.

## Where things are

- `src/lib/selectors.ts`: **every selector, grouped by setting. When Amazon changes, fix it here.**
- `src/lib/hider.ts`: applies the settings to the page and counts what is hidden.
- `src/lib/stylesheet.ts`: turns the selectors into CSS, for both hiding and review mode.
- `src/lib/settings.ts`: the list of settings and their defaults.
- `src/features/cleanLinks.ts`: the product addresses.

## Add a country

Add its address to `matches` in `manifest.json`. It is the only place with domains.

## Decisions

- Hiding a real product is worse than missing an ad, so every selector needs a mark that only the
  ad has.
- Sign-in, checkout, order and account pages are left out with `exclude_globs`, which do not depend
  on the country. The list still has to be checked against the real addresses.
- Links are cleaned when they are clicked or focused, so the page is not watched for them.
- The page is only observed while the popup is open, to keep the count up to date.
- The switches are also cached in `localStorage` for the first paint.
