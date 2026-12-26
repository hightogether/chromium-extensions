import { syncAutoplay } from "./features/autoplay";
import { syncCarousel } from "./features/carousel";
import { watchStripes } from "./features/stripes";
import { attributeFor, DEFAULTS, isActive, loadSettings, normalize, SETTINGS, type Settings } from "./lib/settings";
import { injectStylesheet } from "./lib/stylesheet";

const CACHE_KEY = "twm-settings";
const root = document.documentElement;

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
  root.setAttribute("data-twm-page", location.pathname === "/" ? "home" : "other");
}

function apply(settings: Settings): void {
  for (const { key } of SETTINGS) {
    root.toggleAttribute(attributeFor(key), isActive(settings, key));
  }
  // What CSS cannot do.
  syncCarousel(isActive(settings, "hideCarousel") || isActive(settings, "hideHomeFeed"));
  syncAutoplay(isActive(settings, "stopAutoplay"));
}

function update(settings: Settings): void {
  apply(settings);
  writeCache(settings);
  // Twitch only recalculates the player size when the window changes.
  window.dispatchEvent(new Event("resize"));
}

injectStylesheet();
watchStripes();
markPage();
apply(readCache());

void loadSettings().then(update);
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "sync") void loadSettings().then(update);
});

// Fires for every change of address, including those without a page load.
navigation.addEventListener("currententrychange", markPage);
