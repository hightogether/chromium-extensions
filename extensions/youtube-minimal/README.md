# youtube-minimal

Makes YouTube a calm place: search, check your subscriptions, watch the video and leave.

Build it with `npm run build -- youtube-minimal` and load `dist/youtube-minimal`
(see the [main README](../../README.md)).

## Settings

The popup has a main switch and one switch per setting. Changes apply at once, without
reloading, and are saved in `chrome.storage.sync`.

| Setting | Default | What it does |
| --- | --- | --- |
| Hide Shorts | on | Everywhere, and opens `/shorts/ID` in the normal player |
| Hide filler | on | Trending, Explore, news, Playables, surveys, Premium notices, shop cards, community posts |
| Stop previews on hover | on | Videos no longer play, or download, when the mouse is over a thumbnail |
| Hide home recommendations | off | Leaves only the search box, centered |
| Hide notification count | off | On the bell and in the tab title |
| Stop autoplay | on | Turns off YouTube's own autoplay switch. Playlists still advance |
| Hide end suggestions | on | Cards and videos that cover the end of the video |
| Hide extra buttons | on | Thanks, Clip, Join and Download |
| Hide related videos | off | Also centers the player |
| Hide comments | off | Hides the comments |
| Monochrome style | on | Neutral grays, gray images and the short side menu |

Player ads are out of scope and are not touched.

## Where things are

- `src/lib/selectors.ts`: **every selector that hides something, grouped by setting. When
  YouTube changes, fix it here.**
- `public/theme.css`: the visual style, with colors and spacing as variables at the top.
- `src/lib/settings.ts`: the list of settings and their defaults.
- `src/content.ts`: sets one `data-ytm-*` attribute on `<html>` per active setting.
- `src/features/`: what CSS cannot do (Shorts redirect, autoplay, previews, tab title).
- `src/page.ts`: runs in YouTube's own JavaScript world and tags elements that have no stable
  selector (the Clip and Thanks buttons, the Shorts and Store tabs) using YouTube's data.

## Decisions

- The look is monochrome: neutral grays, and images in gray until hovered (`--ytm-image`).
- YouTube's color variables have generated names (`--t3e41...`). If its colors come back after
  an update, replace those names in the palette block of `theme.css`.
- The hiding CSS is built from `selectors.ts` and injected at `document_start`, so hidden
  content never flashes. Settings are also cached in `localStorage`, because
  `chrome.storage` is too slow for the first paint.
- Community posts stay visible on a channel's own Posts tab.
- With autoplay stopped, turning the switch on in the player lasts until the next video.
- The "Shorts" filter in the search page stays: nothing but its text tells it apart. Its
  results are hidden.
