# tab-tidy

Tidies the open tabs with one click, without losing anything important.

Build it with `npm run build -- tab-tidy` and load `dist/tab-tidy`
(see the [main README](../../README.md)).

## What it does

Everything is in the popup and works on the current window. Nothing happens until a button is
clicked.

| Button | What it does |
| --- | --- |
| Undo | Reopens the last closed tabs in their place and group. Shown only when there is something to undo |
| Close duplicates | Keeps one tab of each address: the active one, or else the pinned, the playing or the last used |
| Group by site | Makes a Chrome group for each site with two loose tabs or more. New tabs join the group their site already has |
| Ungroup | Removes only the groups made by the extension |
| Save | Saves the tabs with a name and the date. It closes nothing |
| Save and close | Saves, checks what was saved and only then closes the tabs |
| Saved sessions | Click one to open it in a new window. They can be renamed and deleted, which asks first |

Sessions keep the order, the pinned tabs and the groups with their name and color. Addresses that
cannot be opened are skipped: the icon shows `!` and the popup lists them until they are dismissed.

## What is never closed

- The active tab, the pinned ones and the ones playing sound.
- Tabs whose address cannot bring them back, such as `about:blank` or `blob:` ones, and files when
  the extension has no access to them.
- With "Close duplicates", tabs in a group made by hand. "Save and close" does close those, as the
  session keeps their group.

## Permissions

| Permission | What it is for | What Chrome says when installing it |
| --- | --- | --- |
| `tabs` | Read the address and title of every tab, to compare, group and save them | "Read your browsing history" |
| `tabGroups` | Read and change the name and color of the groups | "View and manage your tab groups" |
| `storage` | Save the sessions, the last closed tabs and which groups are its own | Nothing |

Chrome has no softer text for `tabs`. The extension does not read the history: it only sees the open
tabs. It has no access to the content of any site and injects nothing.

Everything stays in `chrome.storage.local`, without sync or network requests of its own. It cannot
be turned on in incognito windows.

## Where things are

- `src/lib/`: the logic, without Chrome, so it can be tested. `duplicates.ts` chooses what to close,
  `groups.ts` what to group and whose a group is, `sessions.ts` what to save and undo, and `tabs.ts`
  which tabs are safe to close.
- `src/browser/`: what talks to Chrome. `actions.ts` has one function for each button and `open.ts`
  opens tabs for the sessions and the undo.
- `src/background.ts`: runs the actions one by one.
- `src/popup.ts` and `src/popup/sessionList.ts`: the popup.
- `test/`: run them with `npm test`.

## Decisions

- Two tabs are duplicates only when the whole address is the same, with its parameters and anchor.
- A site is the host without `www.`, so `docs.google.com` and `mail.google.com` are two sites.
- The actions run in the background, because the popup closes when another window opens.
- Tabs are written down before closing them. The last 10 closings can be undone, one by one, even
  after restarting Chrome. What comes back is the address: Chrome does not give the history of the
  tab or what was typed in it.
- A page with unsaved changes can refuse to close. Chrome asks, and the tab stays out of the undo
  while it is open.
- An own group that gets another name or color belongs to the user from then on.
- Group ids change when Chrome restarts. Own groups are then found by their name, their color and at
  least one tab they had. If all their tabs changed, they count as made by hand.
- With more than 10 tabs to open, they arrive in batches of 5 and are unloaded as soon as their
  address and title are known, so each one loads when visited. Unloading before that is faster, but
  leaves the tab blank. The page itself is still requested once.

## Not confirmed

It was checked in a separate Chrome 159 profile without a visible window, with local test pages. It
was not tried with an account that syncs its tab groups, or with tabs in split view.
