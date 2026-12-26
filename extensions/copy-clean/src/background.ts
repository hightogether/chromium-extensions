import { cleanUrl } from "./lib/clean";
import { formatLink } from "./lib/format";
import { readPage } from "./lib/page";
import { loadSettings } from "./lib/settings";

const MENU_ID = "copy-clean-link";
const BADGE_MS = 1500;

let badgeTimer: ReturnType<typeof setTimeout> | undefined;
/** Copies run one by one, because there can only be one offscreen document. */
let lastCopy: Promise<unknown> = Promise.resolve();

async function showBadge(copied: boolean): Promise<void> {
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => void chrome.action.setBadgeText({ text: "" }), BADGE_MS);
  await chrome.action.setBadgeTextColor({ color: "#ffffff" });
  await chrome.action.setBadgeBackgroundColor({ color: copied ? "#1a7f37" : "#b3261e" });
  await chrome.action.setBadgeText({ text: copied ? "✓" : "!" });
}

/** Service workers have no clipboard, so a hidden page of the extension does the copy. */
async function writeClipboard(text: string): Promise<boolean> {
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["CLIPBOARD"],
      justification: "Copy the clean link",
    });
  }
  try {
    return (await chrome.runtime.sendMessage({ copy: text })) === true;
  } finally {
    await chrome.offscreen.closeDocument();
  }
}

/** Shows on the icon whether it worked. Without text there was nothing to copy. */
async function copy(text: string | undefined): Promise<void> {
  let copied = false;
  if (text !== undefined) {
    const current = lastCopy.then(() => writeClipboard(text));
    lastCopy = current.catch(() => undefined);
    copied = await current.catch((error: unknown) => {
      console.error("Could not copy the link", error);
      return false;
    });
  }
  await showBadge(copied);
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Copy clean link",
    contexts: ["link"],
    targetUrlPatterns: ["http://*/*", "https://*/*"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU_ID || !info.linkUrl) return;
  const { extraParams } = await loadSettings();
  await copy(cleanUrl(info.linkUrl, extraParams));
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "copy-link") return;
  const { extraParams, preferredFormat } = await loadSettings();
  const page = readPage(tab, extraParams);
  await copy(page && formatLink(preferredFormat, page.link, page.title));
});
