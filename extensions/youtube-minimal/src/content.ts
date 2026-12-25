import { syncAutoplay } from "./features/autoplay";
import { syncPreviews } from "./features/previews";
import { redirectShorts } from "./features/shorts";
import { syncTitle } from "./features/title";
import { attributeFor, DEFAULTS, isActive, loadSettings, normalize, SETTINGS, type Settings } from "./lib/settings";
import { injectStylesheet } from "./lib/stylesheet";

const CACHE_KEY = "ytm-settings";
const root = document.documentElement;
let current = readCache();

/** chrome.storage is asynchronous. This copy lets the first paint use the right settings. */
function readCache(): Settings {
  try {
    return normalize(JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}"));
  } catch {
    return { ...DEFAULTS };
  }
}

function writeCache(settings: Settings): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Storage is full or blocked: only the first paint is affected.
  }
}

function markPage(): void {
  const path = location.pathname;
  let page = "other";
  if (path === "/") page = "home";
  else if (path === "/watch") page = "watch";
  else if (/^\/post\/|\/(posts|community)\/?$/.test(path)) page = "posts";
  root.setAttribute("data-ytm-page", page);
}

/** What CSS cannot do. Safe to call at any time and as often as needed. */
function runFeatures(): void {
  if (isActive(current, "hideShorts")) redirectShorts();
  syncAutoplay(isActive(current, "stopAutoplay"));
  syncPreviews(isActive(current, "stopPreviews"));
  syncTitle(isActive(current, "hideNotificationCount"));
}

function apply(settings: Settings): void {
  current = settings;
  for (const { key } of SETTINGS) {
    root.toggleAttribute(attributeFor(key), isActive(settings, key));
  }
  runFeatures();
}

function update(settings: Settings): void {
  apply(settings);
  writeCache(settings);
  // YouTube only recalculates the player size when the window changes.
  window.dispatchEvent(new Event("resize"));
}

injectStylesheet();
markPage();
apply(current);

void loadSettings().then(update);
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "sync") void loadSettings().then(update);
});

document.addEventListener("yt-navigate-finish", () => {
  markPage();
  runFeatures();
});
// The autoplay switch only exists once the player has loaded. Media events do not bubble.
document.addEventListener("playing", runFeatures, true);
