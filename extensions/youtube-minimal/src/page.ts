/**
 * Runs in YouTube's own JavaScript world, where its elements expose their data.
 * Some things have no stable selector (the Clip button, the Shorts tab), so this script
 * copies the language-independent part of that data to `data-ytm-tag`, for the CSS to use.
 * It never changes anything else and works the same whatever the settings are.
 */
import { HOOKS } from "./lib/selectors";

const TAG = "data-ytm-tag";
const SECONDARY_ICONS = /^(CONTENT_CUT|MONEY_HEART|MONEY_HAND)/;
const CHANNEL_TABS: [RegExp, string][] = [
  [/\/shorts$/, "shorts-tab"],
  [/\/store$/, "store-tab"],
];
/** YouTube fills the page in stages, so look again a few times instead of observing it. */
const PASSES_MS = [100, 300, 700, 1500, 3000, 6000];

type YouTubeElement = Element & Record<string, any>;

function setTag(element: Element, tag: string | undefined): void {
  if (tag) element.setAttribute(TAG, tag);
  else element.removeAttribute(TAG);
}

function tagWatchButtons(): void {
  for (const button of document.querySelectorAll<YouTubeElement>(HOOKS.watchButtons)) {
    const data = button.rawProps?.data;
    const icon = (typeof data === "function" ? data() : data)?.iconName;
    setTag(button, SECONDARY_ICONS.test(icon ?? "") ? "secondary-button" : undefined);
  }
}

function tagChannelTabs(): void {
  for (const page of document.querySelectorAll<YouTubeElement>(HOOKS.browsePage)) {
    const tabs: any[] = page.data?.contents?.twoColumnBrowseResultsRenderer?.tabs ?? [];
    page.querySelectorAll(HOOKS.channelTab).forEach((element, index) => {
      const url = tabs[index]?.tabRenderer?.endpoint?.commandMetadata?.webCommandMetadata?.url ?? "";
      setTag(element, CHANNEL_TABS.find(([pattern]) => pattern.test(url))?.[1]);
    });
  }
}

function tagAll(): void {
  tagWatchButtons();
  tagChannelTabs();
}

/**
 * Tags the channel tabs before they are painted. It only watches from the start of a
 * navigation until the last pass, and most changes are discarded with one cheap check.
 */
const tabObserver = new MutationObserver((mutations) => {
  const addsTabs = mutations.some(({ addedNodes }) =>
    [...addedNodes].some(
      (node) => node instanceof Element && (node.matches(HOOKS.channelTab) || node.querySelector(HOOKS.channelTab)),
    ),
  );
  if (addsTabs) tagChannelTabs();
});

let timers: number[] = [];

function watchTabs(): void {
  // Those left from the previous page would stop the observer too soon.
  timers.forEach(clearTimeout);
  const pages = document.querySelector(HOOKS.pageManager);
  if (pages) tabObserver.observe(pages, { childList: true, subtree: true });
}

function schedule(): void {
  tagAll();
  timers.forEach(clearTimeout);
  timers = PASSES_MS.map((delay) => window.setTimeout(tagAll, delay));
  timers.push(window.setTimeout(() => tabObserver.disconnect(), PASSES_MS.at(-1)));
}

document.addEventListener("yt-navigate-start", watchTabs);
document.addEventListener("yt-navigate-finish", schedule);
document.addEventListener("yt-page-data-updated", schedule);
