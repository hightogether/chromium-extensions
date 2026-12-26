import assert from "node:assert/strict";
import { test } from "node:test";
import { readPage } from "../src/lib/page";

function read(url: string | undefined, title?: string) {
  return readPage({ url, title } as chrome.tabs.Tab, []);
}

test("the title and the clean link of a tab", () => {
  assert.deepEqual(read("https://example.com/a?gclid=1", "A"), { link: "https://example.com/a", title: "A", changed: true });
  assert.deepEqual(read("https://example.com/a", "a"), { link: "https://example.com/a", title: "a", changed: false });
});

test("an address shown as the title is not a title", () => {
  assert.equal(read("https://www.example.com/a?utm_source=x", "example.com/a?utm_source=x")?.title, "");
  assert.equal(read("https://example.com/ca%C3%B1a?gclid=1", "example.com/caña?gclid=1")?.title, "");
});

test("tabs without a web link give nothing", () => {
  assert.equal(readPage(undefined, []), undefined);
  assert.equal(read(undefined), undefined);
  assert.equal(read("chrome://extensions/", "Extensions"), undefined);
});
