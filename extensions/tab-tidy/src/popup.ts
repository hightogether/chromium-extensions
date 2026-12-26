import { readSnapshot, readTabs } from "./browser/snapshot";
import { readClosed, readMissing, readSessions } from "./browser/store";
import { planDuplicates } from "./lib/duplicates";
import { planGroups } from "./lib/groups";
import { type Action, count, type Result } from "./lib/messages";
import { createSession, findUndo, planSavedClose } from "./lib/sessions";
import { createSessionList, formatDate } from "./popup/sessionList";

const status = document.querySelector<HTMLElement>("#status")!;
const main = document.querySelector<HTMLElement>("#main")!;
const missingSection = document.querySelector<HTMLElement>("#missing")!;
const missingList = document.querySelector<HTMLElement>("#missing-list")!;
const nameInput = document.querySelector<HTMLInputElement>("#name")!;

const REFRESH_MS = 100;

let windowId: number;

function getButton(id: string): HTMLButtonElement {
  return document.querySelector<HTMLButtonElement>(`#${id}`)!;
}

function setButton(id: string, enabled: boolean, detail: string): void {
  const button = getButton(id);
  button.disabled = !enabled;
  button.querySelector("small")!.textContent = detail;
}

async function send(action: Action): Promise<Result> {
  main.inert = true;
  status.textContent = "Working…";
  let result: Result;
  try {
    result = await chrome.runtime.sendMessage<Action, Result>(action);
  } catch {
    result = { text: "Something went wrong. Try again", failed: true };
  }
  main.inert = false;
  await refresh();
  if (result.text) status.textContent = result.text;
  return result;
}

const sessionList = createSessionList(document.querySelector<HTMLElement>("#sessions")!, send);

async function refresh(): Promise<void> {
  const [snapshot, allTabs, closed, missing, sessions] = await Promise.all([
    readSnapshot(windowId),
    readTabs({}),
    readClosed(),
    readMissing(),
    readSessions(),
  ]);
  const { tabs, groups, ownGroups, ownIds, filesAllowed } = snapshot;
  if (!main.inert) status.textContent = `${count(tabs.length, "tab")} in this window`;

  const undo = findUndo(closed, allTabs);
  getButton("undo").hidden = !undo;
  if (undo) setButton("undo", true, `${count(undo.tabs.length, "closed tab")} · ${formatDate(undo.closedAt)}`);

  const { close, kept } = planDuplicates(tabs, { ownGroups: ownIds, filesAllowed });
  setButton("close-duplicates", close.length > 0, [`${close.length || "none"}`, kept && `${kept} kept`].filter(Boolean).join(" · "));
  getButton("close-duplicates").title = kept ? "Pinned, playing and active tabs stay open, and so do the ones in your groups" : "";

  const plans = planGroups(tabs, ownGroups);
  setButton("group", plans.length > 0, plans.length ? count(plans.length, "site") : "none");
  setButton("ungroup", ownIds.size > 0, ownIds.size ? count(ownIds.size, "group") : "none");

  const draft = createSession({ id: "", name: "", savedAt: 0 }, tabs, groups, ownIds);
  const closable = planSavedClose(tabs, draft, filesAllowed).length;
  setButton("save", true, count(tabs.length, "tab"));
  setButton("save-close", closable > 0, closable ? `closes ${closable}, keeps ${tabs.length - closable}` : "nothing to close");

  missingSection.hidden = missing.length === 0;
  missingList.replaceChildren(
    ...missing.map(({ title, url }) => {
      const item = document.createElement("li");
      const address = document.createElement("small");
      address.textContent = url || "No address";
      item.append(title || "Untitled", address);
      return item;
    }),
  );

  sessionList.show(sessions);
  document.querySelector<HTMLElement>("#no-sessions")!.hidden = sessions.length > 0;
}

function bindButtons(): void {
  const bind = (id: string, onClick: () => unknown) => getButton(id).addEventListener("click", onClick);
  bind("undo", () => send({ type: "undo", windowId }));
  bind("close-duplicates", () => send({ type: "close-duplicates", windowId }));
  bind("group", () => send({ type: "group", windowId }));
  bind("ungroup", () => send({ type: "ungroup", windowId }));
  bind("dismiss-missing", () => send({ type: "dismiss-missing" }));

  const save = async (close: boolean) => {
    const { failed } = await send({ type: "save", windowId, name: nameInput.value, close });
    if (!failed) nameInput.value = "";
  };
  bind("save", () => save(false));
  bind("save-close", () => save(true));
  nameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) void save(false);
  });
}

/** Keeps the numbers right while the popup is open. */
function watchChanges(): void {
  let timer: number | undefined;
  const schedule = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!main.inert) void refresh();
    }, REFRESH_MS);
  };
  const { onCreated, onRemoved, onUpdated, onActivated, onAttached, onDetached } = chrome.tabs;
  for (const event of [onCreated, onRemoved, onUpdated, onActivated, onAttached, onDetached, chrome.tabGroups.onUpdated]) {
    (event as chrome.events.Event<() => void>).addListener(schedule);
  }
}

async function start(): Promise<void> {
  windowId = (await chrome.windows.getCurrent()).id!;
  bindButtons();
  await refresh();
  watchChanges();
}

void start();
