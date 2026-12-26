import assert from "node:assert/strict";
import { test } from "node:test";
import { addClosed, type Closed, createClosed, createSession, findUndo, isSameSession, planSavedClose } from "../src/lib/sessions";
import { canOpen } from "../src/lib/tabs";
import { getIds, makeGroup, makeTabs } from "./helpers";

const info = { id: "s1", name: "  My   work ", savedAt: 5 };

test("a session keeps the order, the pinned tabs and the groups", () => {
  const tabs = makeTabs(
    { url: "https://a.com/", title: "A", pinned: true },
    { url: "https://b.com/", active: true },
    { url: "https://c.com/", groupId: 8 },
    { url: "https://d.com/", groupId: 9 },
  );
  const groups = [makeGroup(9, "d.com", "red"), { ...makeGroup(8, "Mine"), collapsed: true }, makeGroup(3, "Other window")];
  const session = createSession(info, [...tabs].reverse(), groups, new Set([9]));
  assert.deepEqual(session, {
    id: "s1",
    name: "My work",
    savedAt: 5,
    tabs: [
      { url: "https://a.com/", title: "A", index: 0, pinned: true, active: false },
      { url: "https://b.com/", title: "", index: 1, pinned: false, active: true },
      { url: "https://c.com/", title: "", index: 2, pinned: false, active: false, group: 1 },
      { url: "https://d.com/", title: "", index: 3, pinned: false, active: false, group: 0 },
    ],
    groups: [
      { title: "d.com", color: "red", collapsed: false, own: true },
      { title: "Mine", color: "blue", collapsed: true, own: false },
    ],
  });
});

test("a session without a name gets one", () => {
  assert.equal(createSession({ ...info, name: " " }, [], [], new Set()).name, "Untitled session");
});

test("a session is well saved only when nothing is missing", () => {
  const session = createSession(info, makeTabs({ url: "https://a.com/" }, { url: "https://b.com/" }), [], new Set());
  const { name, tabs, ...rest } = session;
  assert.ok(isSameSession({ tabs: tabs.map(({ url, ...tab }) => ({ ...tab, url })), name, ...rest }, session));
  assert.ok(!isSameSession(undefined, session));
  assert.ok(!isSameSession({ ...session, tabs: tabs.slice(1) }, session));
});

test("save and close leaves the active, pinned and playing tabs", () => {
  const tabs = makeTabs(
    { url: "https://a.com/", pinned: true },
    { url: "https://b.com/", active: true },
    { url: "https://c.com/", audible: true },
    { url: "https://d.com/", groupId: 4 },
    { url: "blob:https://e.com/1" },
  );
  assert.deepEqual(getIds(planSavedClose(tabs, createSession(info, tabs, [], new Set()), true)), [4]);
});

test("save and close leaves the tabs that changed or appeared after saving", () => {
  const before = makeTabs({ url: "https://a.com/" }, { url: "https://b.com/" });
  const session = createSession(info, before, [], new Set());
  const after = makeTabs({ url: "https://a.com/#new" }, { url: "https://b.com/" }, { url: "https://b.com/" });
  assert.deepEqual(getIds(planSavedClose(after, session, true)), [2]);
});

function close(windowId: number, ...urls: string[]): Closed {
  return createClosed({ closedAt: 1, windowId }, makeTabs(...urls.map((url) => ({ url }))), [], new Set());
}

test("undo brings back the last closed tabs first", () => {
  const history = addClosed(addClosed([], close(1, "https://a.com/")), close(2, "https://b.com/"));
  assert.equal(findUndo(history, [])?.windowId, 2);
  assert.equal(findUndo(history.slice(1), [])?.windowId, 1);
  assert.equal(findUndo([], []), undefined);
});

test("undo leaves out the tabs that did not close", () => {
  const history = [close(1, "https://a.com/", "https://b.com/")];
  assert.deepEqual(getIds(findUndo(history, [{ id: 1, url: "https://a.com/" }])!.tabs), [2]);
  // After a restart another tab can have the same id.
  assert.deepEqual(getIds(findUndo(history, [{ id: 1, url: "https://z.com/" }])!.tabs), [1, 2]);
});

test("closed tabs remember their group and place", () => {
  const tabs = makeTabs({ url: "https://a.com/" }, { url: "https://b.com/", groupId: 8 });
  const closed = createClosed({ closedAt: 1, windowId: 1 }, tabs.slice(1), [makeGroup(8, "b.com")], new Set([8]));
  assert.deepEqual(closed.groups, [{ id: 8, title: "b.com", color: "blue", collapsed: false, own: true }]);
  assert.equal(closed.tabs[0].index, 1);
  assert.equal(closed.tabs[0].group, 0);
});

test("addresses that Chrome cannot open again", () => {
  for (const url of ["https://a.com/", "chrome://settings/", "file:///a", "about:blank"]) assert.ok(canOpen(url), url);
  for (const url of ["", "javascript:1", "blob:https://a.com/1", "devtools://x", "chrome-error://x"]) assert.ok(!canOpen(url), url);
});
