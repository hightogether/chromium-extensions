import { NO_GROUP, type Tab } from "./tabs";

/** Every color of Chrome except grey, which is the one it gives by default. */
const COLORS = ["blue", "red", "yellow", "green", "pink", "purple", "cyan", "orange"] as const;

export interface Group {
  id: number;
  title: string;
  color: string;
  collapsed: boolean;
}

/** A group made by the extension, as it was left. */
export interface OwnGroup {
  id: number;
  /** Also its title. */
  site: string;
  color: string;
  /** The addresses it had, to find it after Chrome restarts and gives it another id. */
  urls: string[];
  /** Changes every time Chrome starts. */
  browserRun: string;
}

export interface SitePlan {
  site: string;
  tabIds: number[];
  /** The group of the site, when the extension already made one. */
  groupId?: number;
}

/** The host without "www.", with the port if there is one. Undefined on pages that are not a web. */
export function readSite(url: string): string | undefined {
  if (!/^https?:/i.test(url)) return undefined;
  try {
    return new URL(url).host.replace(/^www\./, "") || undefined;
  } catch {
    return undefined;
  }
}

/** Always the same color for a site. */
export function pickColor(site: string): (typeof COLORS)[number] {
  let hash = 0;
  for (const char of site) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return COLORS[hash % COLORS.length];
}

/**
 * The open groups that were made by the extension, by id. One that got another name or color
 * belongs to the user from then on.
 */
export function findOwnGroups(
  groups: readonly Group[],
  tabs: readonly Tab[],
  saved: readonly OwnGroup[],
  browserRun: string,
): Map<number, OwnGroup> {
  const openIds = new Set(groups.map(({ id }) => id));
  const own = new Map<number, OwnGroup>();
  const used = new Set<OwnGroup>();
  for (const group of groups) {
    const urls = tabs.filter(({ groupId }) => groupId === group.id).map(({ url }) => url);
    const match = saved.find((candidate) => {
      if (used.has(candidate) || candidate.site !== group.title || candidate.color !== group.color) return false;
      if (candidate.id === group.id) return true;
      const restarted = candidate.browserRun !== browserRun && !openIds.has(candidate.id);
      return restarted && candidate.urls.some((url) => urls.includes(url));
    });
    if (!match) continue;
    used.add(match);
    own.set(group.id, { ...match, id: group.id, urls, browserRun });
  }
  return own;
}

/** Only loose tabs move. Pinned ones cannot be in a group, and the groups of the user stay as they are. */
export function planGroups(tabs: readonly Tab[], ownGroups: ReadonlyMap<number, OwnGroup>): SitePlan[] {
  const loose = new Map<string, number[]>();
  for (const { id, url, pinned, groupId } of tabs) {
    const site = readSite(url);
    if (!site || pinned || groupId !== NO_GROUP) continue;
    loose.set(site, [...(loose.get(site) ?? []), id]);
  }

  const plans: SitePlan[] = [];
  for (const [site, tabIds] of loose) {
    const group = [...ownGroups.values()].find(
      (own) => own.site === site && tabs.some((tab) => tab.groupId === own.id && readSite(tab.url) === site),
    );
    if (group) plans.push({ site, tabIds, groupId: group.id });
    else if (tabIds.length > 1) plans.push({ site, tabIds });
  }
  return plans;
}
