import type { OwnGroup } from "../lib/groups";
import { readSnapshot } from "./snapshot";
import { readBrowserRun, readOwnGroups, write } from "./store";

/** Remembers new groups as made by the extension. */
export async function addOwnGroups(groups: readonly Pick<OwnGroup, "id" | "site" | "color">[]): Promise<void> {
  const browserRun = await readBrowserRun();
  const added = groups.map((group) => ({ ...group, urls: [], browserRun }));
  await write({ ownGroups: [...(await readOwnGroups()), ...added] });
}

/** Forgets the groups that are gone and updates the addresses of the rest. */
export async function refreshOwnGroups(): Promise<void> {
  const { ownGroups } = await readSnapshot();
  await write({ ownGroups: [...ownGroups.values()] });
}
