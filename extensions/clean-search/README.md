# clean-search

Leaves only real results in Google, Bing, DuckDuckGo and Brave Search: no sponsored blocks and
no AI answers.

Build it with `npm run build -- clean-search` and load `dist/clean-search`
(see the [main README](../../README.md)).

## Settings

The popup has a main switch, one switch per search engine and the settings below, shared by all
of them. It also shows how many blocks are hidden on the current page. Changes apply at once and
are saved in `chrome.storage.sync`.

| Setting | Default | What it does |
| --- | --- | --- |
| Sponsored results | on | Hides text ads and product ads, wherever they are |
| AI answers | on | Hides AI Overview, Copilot, Search Assist and Brave's AI answer |
| Links to AI chat | on | Hides the tabs, buttons and suggestions that open the AI mode |
| Related questions and searches | off | Hides "People also ask" and related searches |
| Open Google in Web view | off | Adds `udm=14` to normal searches. Choosing "All" is respected for that query |
| Review mode | off | Fades and outlines what would be hidden, to spot mistakes |
| Never show these domains | empty | One per line. Each one includes its subdomains |

## Where things are

- `src/engines/<name>.ts`: **every selector of that search engine, grouped by setting. When a
  search engine changes, fix it here.**
- `src/lib/engine.ts`: what an engine module has to describe.
- `src/lib/hider.ts`: applies the settings to the page and counts what is hidden.
- `src/lib/stylesheet.ts`: turns the selectors into CSS, for both hiding and review mode.
- `src/lib/settings.ts`: the list of settings and their defaults.
- `src/features/webView.ts`: the Google "Web" view.

## Add a search engine

1. Create `src/engines/<name>.ts`, using `brave.ts` as a model. Check the selectors on real pages.
2. Add it to the list in `src/engines/index.ts`.
3. Add its switch in `src/lib/settings.ts`. The key is the engine's `id`.
4. Add its search address to `matches` in `manifest.json`.

## Decisions

- Hiding a real result is worse than missing an ad, so every selector needs a mark that only ads
  or AI have. Unclear blocks stay: Bing's cards that quote a single site, its shopping panel, and
  Google's "Find related products & services" (that one goes with the related searches).
- The hiding CSS is injected at `document_start`, so nothing flashes. JavaScript only handles
  blocked domains and blocks left empty, such as "People also ask" when AI answers every question.
- No selector depends on visible text, so the language does not matter.
- Google and Bing hide the address of each result behind a redirect. Blocked domains are read
  from the address shown above the title (Google) or decoded from the link (Bing). Google results
  that show no address cannot be blocked.
- The switches are also cached in `localStorage` for the first paint. The blocked domains are not,
  because the search engine could read them there.
- Google links its "Web" tab to `udm=web` now, but `udm=14` still opens the same view.

## Not confirmed on live pages

- DuckDuckGo text ads and all Brave ads: none were shown while testing. Their selectors come from
  the code of each site.
