import type { Group } from "./groups";
import { canComeBack, isProtected, NO_GROUP, type Tab } from "./tabs";

export interface SavedTab {
  url: string;
  title: string;
  index: number;
  pinned: boolean;
  active: boolean;
  /** Its place in the list of groups. */
  group?: number;
}

export interface SavedGroup {
  title: string;
  color: string;
  collapsed: boolean;
  /** Whether the extension made it, so "Ungroup" also works after opening the session. */
  own: boolean;
}

export interface Session {
  id: string;
  name: string;
  savedAt: number;
  tabs: SavedTab[];
  groups: SavedGroup[];
}

/** Tabs closed at once, with the ids they had, to put them back in the same place. */
export interface Closed {
  closedAt: number;
  windowId: number;
  tabs: (SavedTab & { id: number })[];
  groups: (SavedGroup & { id: number })[];
}

const DEFAULT_NAME = "Untitled session";
const MAX_CLOSED = 10;

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim() || DEFAULT_NAME;
}

function captureTabs(tabs: readonly Tab[], groups: readonly Group[], ownGroups: ReadonlySet<number>) {
  const ordered = [...tabs].sort((a, b) => a.index - b.index);
  const usedGroups = groups.filter(({ id }) => ordered.some(({ groupId }) => groupId === id));
  return {
    tabs: ordered.map(({ id, url, title, index, pinned, active, groupId }) => {
      const group = groupId === NO_GROUP ? -1 : usedGroups.findIndex((item) => item.id === groupId);
      return { id, url, title, index, pinned, active, ...(group >= 0 && { group }) };
    }),
    groups: usedGroups.map(({ id, title, color, collapsed }) => ({ id, title, color, collapsed, own: ownGroups.has(id) })),
  };
}

export function createSession(
  { id, name, savedAt }: Pick<Session, "id" | "name" | "savedAt">,
  tabs: readonly Tab[],
  groups: readonly Group[],
  ownGroups: ReadonlySet<number>,
): Session {
  const captured = captureTabs(tabs, groups, ownGroups);
  return {
    id,
    name: cleanName(name),
    savedAt,
    // The ids mean nothing in another window.
    tabs: captured.tabs.map(({ id: _, ...tab }) => tab),
    groups: captured.groups.map(({ id: _, ...group }) => group),
  };
}

export function createClosed(
  { closedAt, windowId }: Pick<Closed, "closedAt" | "windowId">,
  tabs: readonly Tab[],
  groups: readonly Group[],
  ownGroups: ReadonlySet<number>,
): Closed {
  return { closedAt, windowId, ...captureTabs(tabs, groups, ownGroups) };
}

/** Storage changes the order of the keys, so they are sorted before comparing. */
function toStableText(value: unknown): string {
  return JSON.stringify(value, (_, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)))
      : item,
  );
}

export function isSameSession(saved: unknown, session: Session): boolean {
  return saved !== undefined && toStableText(saved) === toStableText(session);
}

/** What "Save and close" can close: tabs that are in the saved session just as they are now. */
export function planSavedClose(tabs: readonly Tab[], session: Session, filesAllowed: boolean): Tab[] {
  const saved = new Map<string, number>();
  for (const { url } of session.tabs) saved.set(url, (saved.get(url) ?? 0) + 1);
  return tabs.filter((tab) => {
    const left = saved.get(tab.url) ?? 0;
    if (left === 0) return false;
    saved.set(tab.url, left - 1);
    return !isProtected(tab) && canComeBack(tab.url, filesAllowed);
  });
}

/** Newest first. */
export function addClosed(history: readonly Closed[], closed: Closed): Closed[] {
  return [closed, ...history].slice(0, MAX_CLOSED);
}

/**
 * The last closed tabs that can be undone. A page with unsaved changes can refuse to close, so
 * the tabs that are still open are left out.
 */
export function findUndo(history: readonly Closed[], openTabs: readonly Pick<Tab, "id" | "url">[]): Closed | undefined {
  const open = new Set(openTabs.map(({ id, url }) => `${id} ${url}`));
  for (const closed of history) {
    const tabs = closed.tabs.filter(({ id, url }) => !open.has(`${id} ${url}`));
    if (tabs.length > 0) return { ...closed, tabs };
  }
  return undefined;
}
