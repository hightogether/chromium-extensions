/** The group id Chrome gives to tabs without a group. */
export const NO_GROUP = -1;

/** The part of a Chrome tab that the extension uses. */
export interface Tab {
  id: number;
  index: number;
  url: string;
  title: string;
  active: boolean;
  pinned: boolean;
  audible: boolean;
  groupId: number;
  lastAccessed: number;
}

/** Schemes Chrome lets an extension open. It turns the rest into something else, or fails. */
const OPENABLE = new Set(["http:", "https:", "file:", "chrome:", "chrome-extension:", "about:", "data:", "view-source:"]);

function readScheme(url: string): string {
  return /^[a-z][a-z\d+.-]*:/i.exec(url)?.[0].toLowerCase() ?? "";
}

export function canOpen(url: string): boolean {
  return OPENABLE.has(readScheme(url));
}

/**
 * Whether closing the tab loses nothing that its address cannot bring back. Pages can write
 * content of their own in an about:blank tab, and files need a permission of the user.
 */
export function canComeBack(url: string, filesAllowed: boolean): boolean {
  const scheme = readScheme(url);
  if (scheme === "about:") return false;
  if (scheme === "file:") return filesAllowed;
  return canOpen(url);
}

/** The active, pinned and playing tabs are never closed. */
export function isProtected(tab: Tab): boolean {
  return tab.active || tab.pinned || tab.audible;
}
