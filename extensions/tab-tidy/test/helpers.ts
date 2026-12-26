import type { Group, OwnGroup } from "../src/lib/groups";
import { NO_GROUP, type Tab } from "../src/lib/tabs";

export const RUN = "this-run";

/** Tabs in order, with ids from 1 and each one used later than the previous. */
export function makeTabs(...tabs: (Partial<Tab> & { url: string })[]): Tab[] {
  return tabs.map((tab, index) => ({
    id: index + 1,
    index,
    title: "",
    active: false,
    pinned: false,
    audible: false,
    groupId: NO_GROUP,
    lastAccessed: index,
    ...tab,
  }));
}

export function makeGroup(id: number, title: string, color = "blue"): Group {
  return { id, title, color, collapsed: false };
}

export function makeOwn(id: number, site: string, urls: string[] = [], browserRun = RUN): OwnGroup {
  return { id, site, color: "blue", urls, browserRun };
}

export function getIds(tabs: readonly { id: number }[]): number[] {
  return tabs.map(({ id }) => id);
}
