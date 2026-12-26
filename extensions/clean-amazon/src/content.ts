import { syncCleanLinks } from "./features/cleanLinks";
import { Hider } from "./lib/hider";
import { isActive, loadSettings, normalize, type Settings } from "./lib/settings";

const CACHE_KEY = "clean-amazon";
const COUNT_INTERVAL_MS = 250;

const hider = new Hider();

/** chrome.storage is asynchronous. This copy lets the first paint use the right settings. */
function readCache(): Settings {
  try {
    return normalize(JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}"));
  } catch {
    return normalize({});
  }
}

/** The page can read its own storage, so the list of brands stays out of it. */
function writeCache({ blockedBrands: _private, ...switches }: Settings): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(switches));
  } catch {
    // Storage is full or blocked: only the first paint is affected.
  }
}

function apply(settings: Settings): void {
  hider.apply(settings);
  syncCleanLinks(isActive(settings, "cleanLinks"));
}

function update(settings: Settings): void {
  apply(settings);
  writeCache(settings);
}

// The popup connects to know how many blocks are hidden, and only then they are counted, because
// counting measures the page.
const ports = new Set<chrome.runtime.Port>();
let timer: number | undefined;

function sendCount(): void {
  timer ??= window.setTimeout(() => {
    timer = undefined;
    const count = hider.count();
    for (const port of ports) port.postMessage(count);
  }, COUNT_INTERVAL_MS);
}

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

apply(readCache());
void loadSettings().then(update);
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "sync") void loadSettings().then(update);
});
