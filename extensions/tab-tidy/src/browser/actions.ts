import { planDuplicates } from "../lib/duplicates";
import { pickColor, planGroups } from "../lib/groups";
import { type Action, count, type Result } from "../lib/messages";
import { addClosed, cleanName, createClosed, createSession, findUndo, isSameSession, planSavedClose } from "../lib/sessions";
import type { Tab } from "../lib/tabs";
import { openTabs } from "./open";
import { addOwnGroups, refreshOwnGroups } from "./ownGroups";
import { readSnapshot, readTabs, type Snapshot } from "./snapshot";
import {
  deleteSession,
  type MissingTab,
  readClosed,
  readMissing,
  readSession,
  write,
  writeSession,
} from "./store";

/** Pages with unsaved changes ask before closing, and Chrome does not answer until then. */
const CLOSE_TIMEOUT_MS = 1000;

/** Writes down the tabs before closing them, so there is always a way back. Tells what happened. */
async function closeTabs(windowId: number, tabs: readonly Tab[], { groups, ownIds }: Snapshot): Promise<string> {
  if (tabs.length === 0) return "closed none";
  const closed = createClosed({ closedAt: Date.now(), windowId }, tabs, groups, ownIds);
  await write({ closed: addClosed(await readClosed(), closed) });
  const ids = tabs.map(({ id }) => id);
  await Promise.race([chrome.tabs.remove(ids), new Promise((resolve) => setTimeout(resolve, CLOSE_TIMEOUT_MS))]);
  const open = new Set((await readTabs({})).map(({ id }) => id));
  const left = ids.filter((id) => open.has(id)).length;
  return `closed ${count(ids.length - left, "tab")}${left ? `, ${left} did not close` : ""}`;
}

async function closeDuplicates(windowId: number): Promise<Result> {
  const snapshot = await readSnapshot(windowId);
  const { close } = planDuplicates(snapshot.tabs, { ownGroups: snapshot.ownIds, filesAllowed: snapshot.filesAllowed });
  const done = await closeTabs(windowId, close, snapshot);
  return { text: done[0].toUpperCase() + done.slice(1) };
}

async function group(windowId: number): Promise<Result> {
  const { tabs, ownGroups } = await readSnapshot(windowId);
  const plans = planGroups(tabs, ownGroups);
  for (const { site, tabIds, groupId } of plans) {
    const ids = tabIds as [number, ...number[]];
    if (groupId !== undefined) {
      await chrome.tabs.group({ groupId, tabIds: ids });
      continue;
    }
    const id = await chrome.tabs.group({ createProperties: { windowId }, tabIds: ids });
    const color = pickColor(site);
    await addOwnGroups([{ id, site, color }]);
    await chrome.tabGroups.update(id, { title: site, color });
  }
  return { text: `Grouped ${count(plans.length, "site")}` };
}

async function ungroup(windowId: number): Promise<Result> {
  const { tabs, ownIds } = await readSnapshot(windowId);
  const ids = tabs.filter(({ groupId }) => ownIds.has(groupId)).map(({ id }) => id);
  if (ids.length > 0) await chrome.tabs.ungroup(ids as [number, ...number[]]);
  return { text: `Removed ${count(ownIds.size, "group")}` };
}

/** Opening a window closes the popup, so the icon tells that there is something to read in it. */
async function reportMissing(missing: readonly MissingTab[]): Promise<void> {
  if (missing.length === 0) return;
  await write({ missing: [...(await readMissing()), ...missing] });
  await chrome.action.setBadgeTextColor({ color: "#ffffff" });
  await chrome.action.setBadgeBackgroundColor({ color: "#b3261e" });
  await chrome.action.setBadgeText({ text: "!" });
}

async function undo(currentWindowId: number): Promise<Result> {
  const history = await readClosed();
  const closed = findUndo(history, await readTabs({}));
  if (!closed) return { text: "Nothing to undo" };
  const original = await chrome.windows.get(closed.windowId).catch(() => undefined);
  const windowId = original?.type === "normal" ? closed.windowId : currentWindowId;
  const { opened, missing } = await openTabs({ windowId, tabs: closed.tabs, groups: closed.groups });
  await reportMissing(missing);
  // Those before it had nothing left to undo.
  const place = history.findIndex(({ closedAt }) => closedAt === closed.closedAt);
  await write({ closed: history.slice(place + 1) });
  return { text: `Reopened ${count(opened, "tab")}` };
}

async function save(windowId: number, name: string, close: boolean): Promise<Result> {
  const { tabs, groups, ownIds } = await readSnapshot(windowId);
  const session = createSession({ id: crypto.randomUUID(), name, savedAt: Date.now() }, tabs, groups, ownIds);
  await writeSession(session);
  if (!isSameSession(await readSession(session.id), session)) {
    return { text: "The session was not saved well, so nothing was closed", failed: true };
  }
  if (!close) return { text: `Saved ${count(tabs.length, "tab")}` };

  // Read again, as the tabs can change while the session is saved.
  const now = await readSnapshot(windowId);
  const done = await closeTabs(windowId, planSavedClose(now.tabs, session, now.filesAllowed), now);
  return { text: `Saved ${count(tabs.length, "tab")}, ${done}` };
}

async function openSession(id: string): Promise<Result> {
  const session = await readSession(id);
  if (!session) return { text: "That session is gone", failed: true };
  const created = await chrome.windows.create({});
  const blank = created?.tabs?.[0]?.id;
  if (!created?.id || blank === undefined) return { text: "Chrome could not open a window", failed: true };

  const { opened, missing, activeId } = await openTabs({ windowId: created.id, ...session });
  await reportMissing(missing);
  if (activeId !== undefined) await chrome.tabs.update(activeId, { active: true }).catch(() => undefined);
  // The window could be closed by now. If nothing opened, this closes it.
  await chrome.tabs.remove(blank).catch(() => undefined);
  return { text: `Opened ${count(opened, "tab")}` };
}

async function renameSession(id: string, name: string): Promise<Result> {
  const session = await readSession(id);
  if (!session) return { text: "That session is gone", failed: true };
  await writeSession({ ...session, name: cleanName(name) });
  return { text: "Renamed" };
}

export async function run(action: Action): Promise<Result> {
  switch (action.type) {
    case "close-duplicates":
      return closeDuplicates(action.windowId);
    case "group":
      return group(action.windowId).finally(refreshOwnGroups);
    case "ungroup":
      return ungroup(action.windowId).finally(refreshOwnGroups);
    case "undo":
      return undo(action.windowId).finally(refreshOwnGroups);
    case "save":
      return save(action.windowId, action.name, action.close);
    case "open-session":
      return openSession(action.id).finally(refreshOwnGroups);
    case "rename-session":
      return renameSession(action.id, action.name);
    case "delete-session":
      await deleteSession(action.id);
      return { text: "Deleted" };
    case "dismiss-missing":
      await write({ missing: [] });
      await chrome.action.setBadgeText({ text: "" });
      return { text: "" };
  }
}
