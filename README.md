# chromium-extensions

A collection of my personal Chrome extensions, written in TypeScript.

## Install and build

```bash
npm install
npm run build            # build all extensions
npm run build -- <name>  # build only one
```

## Load an extension

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `dist/<name>`.
