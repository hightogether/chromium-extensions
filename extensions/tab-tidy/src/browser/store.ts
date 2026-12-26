import type { OwnGroup } from "../lib/groups";
import type { Closed, Session } from "../lib/sessions";

/** A tab that could not be opened again. */
export interface MissingTab {
  title: string;
  url: string;
}

interface Stored {
  closed: Closed[];
  missing: MissingTab[];
  ownGroups: OwnGroup[];
}

/** Each session has its own key, so saving one never rewrites the others. */
const SESSION_PREFIX = "session:";

async function read<Key extends keyof Stored>(key: Key): Promise<Stored[Key]> {
  const stored = await chrome.storage.local.get(key);
  return (stored[key] as Stored[Key] | undefined) ?? [];
}

export const readClosed = () => read("closed");
export const readMissing = () => read("missing");
export const readOwnGroups = () => read("ownGroups");

export async function write(values: Partial<Stored>): Promise<void> {
  await chrome.storage.local.set(values);
}

export async function readSession(id: string): Promise<Session | undefined> {
  const key = SESSION_PREFIX + id;
  return (await chrome.storage.local.get(key))[key] as Session | undefined;
}

/** Newest first. */
export async function readSessions(): Promise<Session[]> {
  const stored = await chrome.storage.local.get(null);
  const sessions = Object.keys(stored)
    .filter((key) => key.startsWith(SESSION_PREFIX))
    .map((key) => stored[key] as Session);
  return sessions.sort((a, b) => b.savedAt - a.savedAt);
}

export async function writeSession(session: Session): Promise<void> {
  await chrome.storage.local.set({ [SESSION_PREFIX + session.id]: session });
}

export async function deleteSession(id: string): Promise<void> {
  await chrome.storage.local.remove(SESSION_PREFIX + id);
}

/** Group ids change when Chrome restarts, which is also when the session storage is emptied. */
export async function readBrowserRun(): Promise<string> {
  const { browserRun } = await chrome.storage.session.get("browserRun");
  if (typeof browserRun === "string") return browserRun;
  const created = crypto.randomUUID();
  await chrome.storage.session.set({ browserRun: created });
  return created;
}
