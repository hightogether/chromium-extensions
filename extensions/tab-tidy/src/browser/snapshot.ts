import { findOwnGroups, type Group, type OwnGroup } from "../lib/groups";
import { NO_GROUP, type Tab } from "../lib/tabs";
import { readBrowserRun, readOwnGroups } from "./store";

export interface Snapshot {
  tabs: Tab[];
  groups: Group[];
  /** The groups made by the extension, by id. */
  ownGroups: Map<number, OwnGroup>;
  ownIds: Set<number>;
  filesAllowed: boolean;
}

/** While a tab goes to another page, that page is its address. */
export function readAddress(tab: chrome.tabs.Tab): string {
  return tab.pendingUrl || tab.url || "";
}

function toTab(tab: chrome.tabs.Tab): Tab {
  return {
    id: tab.id ?? chrome.tabs.TAB_ID_NONE,
    index: tab.index,
    url: readAddress(tab),
    title: tab.title ?? "",
    active: tab.active,
    pinned: tab.pinned,
    audible: tab.audible ?? false,
    groupId: tab.groupId ?? NO_GROUP,
    lastAccessed: tab.lastAccessed ?? 0,
  };
}

export async function readTabs(query: chrome.tabs.QueryInfo): Promise<Tab[]> {
  return (await chrome.tabs.query(query)).map(toTab);
}

/** The tabs of a window, or of all of them without an id. */
export async function readSnapshot(windowId?: number): Promise<Snapshot> {
  const query = windowId === undefined ? {} : { windowId };
  const [tabs, groups, saved, browserRun, filesAllowed] = await Promise.all([
    readTabs(query),
    chrome.tabGroups.query(query),
    readOwnGroups(),
    readBrowserRun(),
    chrome.extension.isAllowedFileSchemeAccess(),
  ]);
  const named = groups.map(({ id, title = "", color, collapsed }) => ({ id, title, color, collapsed }));
  const ownGroups = findOwnGroups(named, tabs, saved, browserRun);
  return { tabs, groups: named, ownGroups, ownIds: new Set(ownGroups.keys()), filesAllowed };
}
