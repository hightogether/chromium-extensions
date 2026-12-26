import assert from "node:assert/strict";
import { test } from "node:test";
import { findOwnGroups, pickColor, planGroups, readSite } from "../src/lib/groups";
import { getIds, makeGroup, makeOwn, makeTabs, RUN } from "./helpers";

const none = new Map();

test("the site is the host without www", () => {
  assert.equal(readSite("https://www.example.com/a?b#c"), "example.com");
  assert.equal(readSite("https://docs.example.com/"), "docs.example.com");
  assert.equal(readSite("http://localhost:3000/"), "localhost:3000");
  assert.equal(readSite("chrome://extensions/"), undefined);
  assert.equal(readSite("file:///a.txt"), undefined);
  assert.equal(readSite(""), undefined);
});

test("a site keeps its color", () => {
  assert.equal(pickColor("example.com"), pickColor("example.com"));
});

test("only sites with two tabs or more get a group", () => {
  const tabs = makeTabs({ url: "https://a.com/1" }, { url: "https://b.com/" }, { url: "https://www.a.com/2" });
  assert.deepEqual(planGroups(tabs, none), [{ site: "a.com", tabIds: [1, 3] }]);
});

test("pinned tabs do not move or count", () => {
  const tabs = makeTabs({ url: "https://a.com/1", pinned: true }, { url: "https://a.com/2" });
  assert.deepEqual(planGroups(tabs, none), []);
});

test("tabs in a group made by hand do not move or count", () => {
  const tabs = makeTabs({ url: "https://a.com/1", groupId: 7 }, { url: "https://a.com/2" });
  assert.deepEqual(planGroups(tabs, none), []);
});

test("a new tab joins the group its site already has", () => {
  const tabs = makeTabs({ url: "https://a.com/1", groupId: 7 }, { url: "https://a.com/2" });
  assert.deepEqual(planGroups(tabs, new Map([[7, makeOwn(7, "a.com")]])), [{ site: "a.com", tabIds: [2], groupId: 7 }]);
});

test("a group whose tabs moved on to other sites does not count", () => {
  const tabs = makeTabs({ url: "https://b.com/", groupId: 7 }, { url: "https://a.com/2" });
  assert.deepEqual(planGroups(tabs, new Map([[7, makeOwn(7, "a.com")]])), []);
});

test("groups made by hand are never taken as own, even with the name of a site", () => {
  const tabs = makeTabs({ url: "https://a.com/1", groupId: 7 }, { url: "https://a.com/2", groupId: 8 });
  const own = findOwnGroups([makeGroup(7, "a.com"), makeGroup(8, "a.com")], tabs, [makeOwn(8, "a.com", ["https://a.com/1"])], RUN);
  assert.deepEqual(getIds([...own.values()]), [8]);
});

test("an own group with another name or color belongs to the user", () => {
  const saved = [makeOwn(7, "a.com"), makeOwn(8, "b.com")];
  assert.equal(findOwnGroups([makeGroup(7, "Work"), makeGroup(8, "b.com", "red")], [], saved, RUN).size, 0);
});

test("own groups are found after a restart only by name, color and a shared tab", () => {
  const tabs = makeTabs({ url: "https://a.com/1", groupId: 70 }, { url: "https://a.com/9", groupId: 80 });
  const groups = [makeGroup(70, "a.com"), makeGroup(80, "a.com")];
  const saved = [makeOwn(7, "a.com", ["https://a.com/1", "https://a.com/2"], "last-run")];
  assert.deepEqual([...findOwnGroups(groups, tabs, saved, RUN).keys()], [70]);
  // In the same run the id has not changed, so this is a group made by hand.
  assert.equal(findOwnGroups(groups, tabs, [{ ...saved[0], browserRun: RUN }], RUN).size, 0);
});
