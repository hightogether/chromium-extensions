# chromium-extensions

A collection of my personal Chrome extensions, written in TypeScript.

## Extensions

| Extension | What it does | Works on | Chrome |
| --- | --- | --- | --- |
| [clean-amazon](extensions/clean-amazon/README.md) | Only real products: no sponsored items, no AI and no distractions | Amazon (`.es` and `.com`) | 123+ |
| [clean-search](extensions/clean-search/README.md) | Leaves only real results: no sponsored blocks and no AI answers | Google (`.com` and `.es`), Bing, DuckDuckGo, Brave Search | 123+ |
| [copy-clean](extensions/copy-clean/README.md) | Copies the link of the page without trackers, alone, as Markdown or with its title | Any site | 123+ |
| [tab-tidy](extensions/tab-tidy/README.md) | Closes duplicate tabs, groups them by site and saves sessions, with undo | Open tabs | 123+ |
| [twitch-minimal](extensions/twitch-minimal/README.md) | A calm Twitch: no recommended channels, carousel, filler or chat extras, in a monochrome style | Twitch | 123+ |
| [youtube-minimal](extensions/youtube-minimal/README.md) | A calm YouTube: no Shorts, filler or autoplay, in a monochrome style | YouTube | 123+ |

Each one has a popup, with its settings if it has any. Their READMEs list every setting, the main
files and the decisions behind them.

## Install and build

Needs Node.js 20.11 or later.

```bash
npm install
npm run build            # build all extensions
npm run build -- <name>  # build only one
npm run typecheck        # check the types, which the build does not do
npm test                 # run the tests
```

## Load an extension

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `dist/<name>`.

After changing the code, build again, click the reload button of the extension in
`chrome://extensions` and refresh the page.

## Structure

```
extensions/<name>/
  manifest.json   copied to dist/<name>
  public/         static files (popup, styles, icons), copied as they are
  src/*.ts        each file here is bundled into a .js with the same name
  src/**/         shared modules, imported by the files above
  test/*.test.ts  optional tests, run in Node
scripts/build.mjs the build script, based on esbuild
scripts/test.mjs  bundles the tests and runs them with node --test
dist/             build output, not committed
```

## Add an extension

1. Create `extensions/<name>/` with a `manifest.json`. The build finds it on its own.
2. Put the entry points directly in `src/` and use their `.js` names in the manifest
   (`src/content.ts` becomes `content.js`).
3. Add a README and a row to the table above.

Use Manifest V3 and ask for as little as possible: specific sites instead of `<all_urls>`, and
only the permissions in use. The current ones only need `storage`, except copy-clean and tab-tidy, whose
READMEs explain each of their permissions.
