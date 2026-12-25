import { findEngine } from "./engines";
import { openWebView } from "./features/webView";
import type { Engine } from "./lib/engine";
import { Hider } from "./lib/hider";
import { loadSettings, normalize, type Settings } from "./lib/settings";

const CACHE_KEY = "clean-search";
const COUNT_INTERVAL_MS = 250;

/** chrome.storage is asynchronous. This copy lets the first paint use the right settings. */
function readCache(): Settings {
  try {
    return normalize(JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}"));
  } catch {
    return normalize({});
  }
}

/** The page can read its own storage, so the list of blocked domains stays out of it. */
function writeCache({ blockedDomains: _private, ...switches }: Settings): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(switches));
  } catch {
    // Storage is full or blocked: only the first paint is affected.
  }
}

function start(engine: Engine): void {
  const hider = new Hider(engine);
  const ports = new Set<chrome.runtime.Port>();

  const apply = (settings: Settings) => {
    hider.apply(settings);
    if (engine.id === "google" && settings.enabled && settings.google && settings.webView) openWebView();
  };
  const update = (settings: Settings) => {
    apply(settings);
    writeCache(settings);
  };

  apply(readCache());
  void loadSettings().then(update);
  chrome.storage.onChanged.addListener((_changes, area) => {
    if (area === "sync") void loadSettings().then(update);
  });

  // The popup connects to know how many blocks are hidden, and only then they are counted.
  // Counting measures the page, so it is not done on every change.
  let timer: number | undefined;
  const sendCount = () => {
    timer ??= window.setTimeout(() => {
      timer = undefined;
      const count = hider.count();
      for (const port of ports) port.postMessage(count);
    }, COUNT_INTERVAL_MS);
  };
  chrome.runtime.onConnect.addListener((port) => {
    ports.add(port);
    port.onDisconnect.addListener(() => {
      ports.delete(port);
      if (ports.size === 0) hider.onPass = undefined;
      hider.refresh();
    });
    hider.onPass = sendCount;
    hider.refresh();
  });
}

const engine = findEngine(new URL(location.href));
if (engine) start(engine);
