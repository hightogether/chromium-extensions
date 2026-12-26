# copy-clean

Copies the link of the current page without trackers, in the format you choose.

Build it with `npm run build -- copy-clean` and load `dist/copy-clean`
(see the [main README](../../README.md)).

## Ways to copy

- **Popup**: shows the clean link and copies it alone, as Markdown (`[title](link)`) or as the title
  and the link in two lines.
- **Shortcut**, `Alt+Shift+C` (`⌥⇧C` on a Mac): copies in the preferred format without opening the
  popup. The icon shows `✓`, or `!` when there is nothing to copy. Change it in
  `chrome://extensions/shortcuts`.
- **Right click on a link**, "Copy clean link": copies that link alone.

Pages without a web link, such as `chrome://` ones, have nothing to copy. The popup says so and
still shows the settings.

## Settings

Changes apply at once and are saved in `chrome.storage.sync`.

| Setting | Default | What it does |
| --- | --- | --- |
| Preferred format | Link only | What the shortcut copies |
| Also remove these parameters | empty | One per line. Removed on every site. `promo_*` covers every name that starts with `promo_` |

## Permissions

| Permission | What it is for |
| --- | --- |
| `activeTab` | Read the address and title of the current tab, only when you open the popup or use the shortcut |
| `clipboardWrite` | Copy from the shortcut and the menu, where there is no click on a page of the extension |
| `contextMenus` | Add "Copy clean link" to the menu of the links |
| `offscreen` | Open the hidden page that does that copy, as service workers have no clipboard |
| `storage` | Save the two settings |

It has no access to any site, makes no network requests and does not save the copied links.

## Where things are

- `src/lib/rules.ts`: **every parameter that is removed, on all sites or only on some. Add new
  trackers here.**
- `src/lib/clean.ts`: applies the rules to a link. It does not use Chrome, so it can be tested.
- `src/lib/format.ts`: the formats and the Markdown escaping.
- `src/lib/page.ts`: the clean link and the title of a tab.
- `src/background.ts`: the shortcut, the menu and the icon badge.
- `src/offscreen.ts`: the hidden page that writes to the clipboard.
- `test/`: run them with `npm test`.

## Decisions

- A long link is better than a broken one, so unknown parameters stay. A name that is a tracker on
  one site and content on another, like `si` or `t`, is only removed on the sites in `SITE_RULES`.
- What stays in the query keeps its exact text. Anchors are never touched.
- Amazon products become `/dp/ID`, as in clean-amazon. As there, the chosen variant (`th`, `psc`),
  the seller (`smid`, `m`, `aod`) and the language stay, because they change what the page shows.
- Short links and redirects are not followed, so what is behind them is not cleaned.
- Nothing is injected in the pages to copy. That avoids the `scripting` permission, works where
  scripts are not allowed and does not let the page see the copy.
- In Markdown, the parentheses of the link become `%28` and `%29`, as not every app understands `\)`.
- Chrome uses the address as the title of pages without one, trackers included. It is ignored, and
  the clean link takes its place.

## Not confirmed

The "Copy clean link" entry was not clicked by hand: the test browser cannot open the native menu.
What it does when chosen was checked by sending its event.
