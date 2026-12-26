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

function writeCache(settings: Settings): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Storage is full or blocked: only the first paint is affected.
  }
}

function apply(settings: Settings): void {
  hider.apply(settings);
  syncCleanLinks(isActive(settings, "cleanLinks"));
  sendCount();
}

function update(settings: Settings): void {
  apply(settings);
  writeCache(settings);
}

// The popup connects to know how many blocks are hidden. Counting measures the page, so the page
// is only observed and counted while the popup is open.
const ports = new Set<chrome.runtime.Port>();
const observer = new MutationObserver(sendCount);
let timer: number | undefined;

function sendCount(): void {
  if (ports.size === 0) return;
  timer ??= window.setTimeout(() => {
    timer = undefined;
    const count = hider.count();
    for (const port of ports) port.postMessage(count);
  }, COUNT_INTERVAL_MS);
}

chrome.runtime.onConnect.addListener((port) => {
  ports.add(port);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  port.onDisconnect.addListener(() => {
    ports.delete(port);
    if (ports.size === 0) observer.disconnect();
  });
  sendCount();
});

apply(readCache());
void loadSettings().then(update);
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "sync") void loadSettings().then(update);
});
