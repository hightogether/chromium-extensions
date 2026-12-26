import assert from "node:assert/strict";
import { test } from "node:test";
import { formatLink } from "../src/lib/format";

const LINK = "https://example.com/a";

test("link only", () => {
  assert.equal(formatLink("link", LINK, "Title"), LINK);
});

test("title and link in two lines", () => {
  assert.equal(formatLink("title", LINK, "  A\n title "), `A title\n${LINK}`);
  assert.equal(formatLink("title", LINK, " "), LINK);
});

test("Markdown", () => {
  assert.equal(formatLink("markdown", LINK, "Title (2026) | Site"), `[Title (2026) | Site](${LINK})`);
  assert.equal(formatLink("markdown", LINK, ""), `[${LINK}](${LINK})`);
});

test("Markdown escapes the title", () => {
  assert.equal(
    formatLink("markdown", LINK, "[a] *b* _c_ `d` <e> ~f~ \\ &amp; R&D"),
    `[\\[a\\] \\*b\\* \\_c\\_ \\\`d\\\` \\<e\\> \\~f\\~ \\\\ \\&amp; R&D](${LINK})`,
  );
});

test("Markdown escapes the link", () => {
  assert.equal(
    formatLink("markdown", "https://en.wikipedia.org/wiki/Mercury_(planet)#Orbit", "Mercury"),
    "[Mercury](https://en.wikipedia.org/wiki/Mercury_%28planet%29#Orbit)",
  );
});
