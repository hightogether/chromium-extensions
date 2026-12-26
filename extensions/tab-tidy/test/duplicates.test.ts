import assert from "node:assert/strict";
import { test } from "node:test";
import { planDuplicates } from "../src/lib/duplicates";
import type { Tab } from "../src/lib/tabs";
import { getIds, makeTabs } from "./helpers";

const url = "https://example.com/a";

function plan(tabs: Tab[], ownGroups: number[] = [], filesAllowed = true) {
  const { close, kept } = planDuplicates(tabs, { ownGroups: new Set(ownGroups), filesAllowed });
  return { close: getIds(close), kept };
}

test("the last used copy stays when nothing else tells them apart", () => {
  assert.deepEqual(plan(makeTabs({ url }, { url, lastAccessed: 9 }, { url })), { close: [1, 3], kept: 0 });
});

test("the playing copy wins over the last used", () => {
  assert.deepEqual(plan(makeTabs({ url, audible: true }, { url })), { close: [2], kept: 0 });
});

test("the pinned copy wins over the last used", () => {
  assert.deepEqual(plan(makeTabs({ url, pinned: true }, { url }, { url })), { close: [2, 3], kept: 0 });
});

test("the active copy wins over the last used", () => {
  assert.deepEqual(plan(makeTabs({ url, active: true }, { url })), { close: [2], kept: 0 });
});

test("active, pinned and playing copies are never closed", () => {
  const tabs = makeTabs({ url, pinned: true }, { url, pinned: true }, { url, audible: true }, { url, active: true }, { url });
  assert.deepEqual(plan(tabs), { close: [5], kept: 3 });
});

test("only the whole address counts, with its anchor and parameters", () => {
  const tabs = makeTabs(
    { url },
    { url: `${url}#one` },
    { url: `${url}#two` },
    { url: `${url}?b=1` },
    { url: `${url}?b=2` },
    { url: `${url}/` },
    { url: "http://example.com/a" },
  );
  assert.deepEqual(plan(tabs), { close: [], kept: 0 });
  assert.deepEqual(plan(makeTabs({ url: `${url}#one` }, { url: `${url}#one` })), { close: [1], kept: 0 });
});

test("tabs in a group made by hand stay, and the ones in a group of the extension do not", () => {
  const tabs = makeTabs({ url, groupId: 7 }, { url, groupId: 8 }, { url });
  assert.deepEqual(plan(tabs, [8]), { close: [2], kept: 1 });
});

test("tabs that could not come back stay", () => {
  assert.deepEqual(plan(makeTabs({ url: "" }, { url: "" })), { close: [], kept: 0 });
  assert.deepEqual(plan(makeTabs({ url: "about:blank" }, { url: "about:blank" })), { close: [], kept: 1 });
  assert.deepEqual(plan(makeTabs({ url: "blob:https://a.com/1" }, { url: "blob:https://a.com/1" })), { close: [], kept: 1 });
  const files = makeTabs({ url: "file:///a.txt" }, { url: "file:///a.txt" });
  assert.deepEqual(plan(files, [], false), { close: [], kept: 1 });
  assert.deepEqual(plan(files, [], true), { close: [1], kept: 0 });
});
