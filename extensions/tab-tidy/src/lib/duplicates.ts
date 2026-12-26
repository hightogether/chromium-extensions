import { canComeBack, isProtected, NO_GROUP, type Tab } from "./tabs";

export interface DuplicatePlan {
  close: Tab[];
  /** Extra copies that stay open because closing them is not allowed. */
  kept: number;
}

export interface DuplicateOptions {
  /** The groups made by the extension. The tabs of any other group are not touched. */
  ownGroups: ReadonlySet<number>;
  filesAllowed: boolean;
}

/** Best tab to keep first: active, pinned, playing and then the last one used. */
function compareToKeep(a: Tab, b: Tab): number {
  return (
    Number(b.active) - Number(a.active) ||
    Number(b.pinned) - Number(a.pinned) ||
    Number(b.audible) - Number(a.audible) ||
    b.lastAccessed - a.lastAccessed ||
    a.index - b.index
  );
}

/** Two tabs are duplicates only when their whole address is the same, anchor included. */
export function planDuplicates(tabs: readonly Tab[], { ownGroups, filesAllowed }: DuplicateOptions): DuplicatePlan {
  const byUrl = new Map<string, Tab[]>();
  for (const tab of tabs) {
    if (!tab.url) continue;
    const copies = byUrl.get(tab.url);
    if (copies) copies.push(tab);
    else byUrl.set(tab.url, [tab]);
  }

  const extras = [...byUrl.values()].flatMap((copies) => copies.sort(compareToKeep).slice(1));
  const close = extras.filter(
    (tab) =>
      !isProtected(tab) &&
      canComeBack(tab.url, filesAllowed) &&
      (tab.groupId === NO_GROUP || ownGroups.has(tab.groupId)),
  );
  return { close: close.sort((a, b) => a.index - b.index), kept: extras.length - close.length };
}
