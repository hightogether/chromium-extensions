import type { SavedGroup, SavedTab } from "../lib/sessions";
import { canOpen } from "../lib/tabs";
import { addOwnGroups } from "./ownGroups";
import { readAddress } from "./snapshot";
import type { MissingTab } from "./store";

/** With more tabs than this, the ones in the background are unloaded as they open. */
const LOAD_ALL_UP_TO = 10;
const BATCH_SIZE = 5;
const LOAD_TIMEOUT_MS = 5000;
const POLL_MS = 50;

interface OpenOptions {
  windowId: number;
  tabs: readonly SavedTab[];
  /** Those with the id of a group still in the window are joined, not created. */
  groups: readonly (SavedGroup & { id?: number })[];
}

interface Opened {
  opened: number;
  missing: MissingTab[];
  activeId?: number;
}

/** Tells the title of the page from the address that Chrome shows until it arrives. */
function hasTitle({ title, url }: chrome.tabs.Tab): boolean {
  return !!title && !url?.includes(title);
}

/**
 * Unloads a tab once its address and title have arrived, so it loads when it is visited. Before
 * that, Chrome would leave it blank. A tab that takes too long is left to load.
 */
async function unload(tabId: number): Promise<void> {
  const deadline = Date.now() + LOAD_TIMEOUT_MS;
  try {
    for (;;) {
      const tab = await chrome.tabs.get(tabId);
      const arrived = !!tab.url && !tab.pendingUrl;
      const late = Date.now() > deadline;
      if (arrived && (hasTitle(tab) || tab.status === "complete" || late)) break;
      if (late) return;
      await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    }
    await chrome.tabs.discard(tabId);
  } catch {
    // It was closed, or Chrome wants to keep it loaded.
  }
}

async function windowExists(windowId: number): Promise<boolean> {
  return chrome.windows.get(windowId).then(
    () => true,
    () => false,
  );
}

async function joinableGroup(id: number | undefined, windowId: number): Promise<number | undefined> {
  if (id === undefined) return undefined;
  const group = await chrome.tabGroups.get(id).catch(() => undefined);
  return group?.windowId === windowId ? id : undefined;
}

/** Opens the tabs in their place, with their groups, and lists the ones that could not be opened. */
export async function openTabs({ windowId, tabs, groups }: OpenOptions): Promise<Opened> {
  const missing: MissingTab[] = [];
  const groupIds = new Map<number, number>();
  const created: { id: number; group: SavedGroup }[] = [];
  const lazy = tabs.length > LOAD_ALL_UP_TO;
  let opened = 0;
  let activeId: number | undefined;
  let unloading: Promise<void>[] = [];

  const setGroup = async (tab: chrome.tabs.Tab, place: number | undefined) => {
    const tabId = tab.id!;
    const group = place === undefined ? undefined : groups[place];
    if (place === undefined || !group) {
      // Chrome adds to a group the tabs that open in the middle of it.
      if ((await chrome.tabs.get(tabId)).groupId !== chrome.tabGroups.TAB_GROUP_ID_NONE) await chrome.tabs.ungroup(tabId);
      return;
    }
    const known = groupIds.get(place) ?? (await joinableGroup(group.id, windowId));
    if (known !== undefined) {
      groupIds.set(place, known);
      await chrome.tabs.group({ groupId: known, tabIds: tabId });
      return;
    }
    const id = await chrome.tabs.group({ createProperties: { windowId }, tabIds: tabId });
    groupIds.set(place, id);
    await chrome.tabGroups.update(id, { title: group.title, color: group.color as chrome.tabGroups.Color });
    created.push({ id, group });
  };

  for (const { url, title, index, pinned, active, group } of tabs) {
    if (!canOpen(url)) {
      missing.push({ title, url });
      continue;
    }
    let tab: chrome.tabs.Tab;
    try {
      tab = await chrome.tabs.create({ windowId, url, index, pinned, active: false });
    } catch {
      // Closing the window halfway is a choice of the user, not a list of broken tabs.
      if (!(await windowExists(windowId))) break;
      missing.push({ title, url });
      continue;
    }
    opened += 1;
    if (active) activeId = tab.id;
    await setGroup(tab, group).catch((error: unknown) => console.warn("Could not group", readAddress(tab), error));

    if (!lazy || active) continue;
    unloading.push(unload(tab.id!));
    if (unloading.length === BATCH_SIZE) {
      await Promise.all(unloading);
      unloading = [];
    }
  }
  await Promise.all(unloading);

  for (const { id, group } of created) {
    if (group.collapsed) await chrome.tabGroups.update(id, { collapsed: true }).catch(() => undefined);
  }
  const own = created.filter(({ group }) => group.own);
  if (own.length > 0) await addOwnGroups(own.map(({ id, group }) => ({ id, site: group.title, color: group.color })));
  return { opened, missing, activeId };
}
