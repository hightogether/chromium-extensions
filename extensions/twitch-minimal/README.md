# twitch-minimal

Makes Twitch a calm place: search or check the channels you follow, watch the stream and leave.

Build it with `npm run build -- twitch-minimal` and load `dist/twitch-minimal`
(see the [main README](../../README.md)).

## Settings

The popup has a main switch and one switch per setting. Changes apply at once, without
reloading, and are saved in `chrome.storage.sync`.

| Setting | Default | What it does |
| --- | --- | --- |
| Hide recommended channels | on | Side menu, including "Viewers of X also watch". Followed channels stay |
| Hide home carousel | on | Also keeps its video paused |
| Hide filler | on | Prime offers, the sign-up banner, display ads, sponsored banners, offers around the stream and the channel's goals |
| Hide home recommendations | off | Leaves only the search box, centered |
| Hide viewer counts | off | Side menu, cards, search, category pages and the stream itself |
| Stop autoplay | on | Cancels the countdown after a recording and hides the suggestions |
| Hide extra buttons | on | Gift a sub and Bits. Follow, Subscribe and Share stay |
| Hide About and panels | off | Under a stream or recording. The About tab of a channel stays |
| Hide chat extras | on | Top gifters, gift offers, Drops, goals, hype trains and promotions. Pinned messages, polls and predictions stay |
| Easier chat | on | Messages alternate between two shades. In theater mode the video fills the window and the chat floats over it, see-through |
| Hide chat | off | The player takes the free space, also in theater mode |
| Monochrome style | on | Neutral grays, and gray images that get their color back on hover |

Player ads are out of scope and are not touched.

## Where things are

- `src/lib/selectors.ts`: **every selector that hides something, grouped by setting. When
  Twitch changes, fix it here.** It also lists which chat events and notices count as extras.
- `public/theme.css`: the visual style, with colors and spacing as variables at the top.
- `src/lib/settings.ts`: the list of settings and their defaults.
- `src/content.ts`: sets one `data-twm-*` attribute on `<html>` per active setting.
- `src/features/`: what CSS cannot do (pausing the carousel, canceling autoplay, shading messages).
- `src/page.ts`: runs in Twitch's own JavaScript world and tags each chat event with its type.

## Decisions

- The hiding CSS is built from `selectors.ts` and injected at `document_start`, so hidden
  content never flashes. Settings are also cached in `localStorage`, because
  `chrome.storage` is too slow for the first paint.
- There is no `MutationObserver`. Elements the scripts must notice get a 1 ms CSS animation, and
  `animationstart` listeners react to it, so the only work per chat message is setting its shade.
- Shades are set when a message arrives and never change. With `:nth-child()` all of them would
  swap every time Twitch removes the oldest message.
- A hype train, a poll and a pinned message look alike in the page. Their type only exists in
  React's data, which `page.ts` reads. If that stops working, Drops, hype trains and promotions
  are still recognized by class name, and everything else stays visible.
- Twitch shows one chat event at a time. When the current one is hidden, those waiting behind it
  are shown, so a Drop never covers a poll.
- The button that cancels autoplay does nothing right after it appears, so it is pressed again
  every 700 ms until the countdown is gone.
- Hiding the chat does not disconnect it: turning it back on shows it as it was.
- The collapsed side menu does not say which channels are recommended, so everything outside the
  followed channels is hidden there.

## Testing

Tested on the live site without an account, and then used with one without problems. Hype trains,
goals in the chat, polls, sponsored banners and offers were only tested with simulated elements, and
no display ad showed up during the tests, so look there first if something slips through.
