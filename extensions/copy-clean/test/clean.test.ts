import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanUrl, parseParams } from "../src/lib/clean";

/** Every link and what it must become. */
function check(name: string, cases: [link: string, clean: string][]): void {
  test(name, () => {
    for (const [link, clean] of cases) assert.equal(cleanUrl(link), clean);
  });
}

function checkUntouched(name: string, links: string[]): void {
  check(name, links.map((link) => [link, link]));
}

check("known trackers go on any site", [
  ["https://example.com/a?utm_source=x&utm_medium=y&id=7", "https://example.com/a?id=7"],
  ["https://example.com/a?fbclid=1&gclid=2&msclkid=3&mc_eid=4&igshid=5", "https://example.com/a"],
  ["https://example.com/a?UTM_Source=x&b=1&utm_source=again", "https://example.com/a?b=1"],
  ["https://example.com/a?utm%5Fsource=x&b=1", "https://example.com/a?b=1"],
]);

checkUntouched("ambiguous parameters stay on other sites", [
  "https://example.com/?si=1&t=2&s=3&ref=4&tag=5&feature=6&source=7&pp=8&ved=9",
  "https://notyoutube.com/watch?v=abc&si=1",
  "https://youtube.com.example.com/watch?v=abc&si=1",
]);

checkUntouched("links without trackers stay the same", [
  "https://example.com/",
  "https://example.com/path/page.html",
  "https://example.com/search?q=red+shoes&page=2&sort=price&filter=a&filter=b",
  "http://localhost:3000/?debug",
]);

checkUntouched("a clean query is never rewritten", ["https://example.com/?a&b=&c=x%20y+z&d=1,2&&e=%2F/"]);

check("the rest of the query keeps its exact text", [
  ["https://example.com/?flag&utm_source=x&q=a%20b+c&e=%zz", "https://example.com/?flag&q=a%20b+c&e=%zz"],
]);

check("anchors stay", [
  ["https://example.com/doc?utm_source=x#part-2", "https://example.com/doc#part-2"],
  ["https://example.com/doc?a=1&gclid=x#/route?utm_source=y", "https://example.com/doc?a=1#/route?utm_source=y"],
  ["https://example.com/doc#part-2", "https://example.com/doc#part-2"],
]);

check("YouTube keeps the video, the minute and the list", [
  ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=PL1&index=3&si=x&pp=y&feature=share", "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=PL1&index=3"],
  ["https://youtu.be/dQw4w9WgXcQ?si=abc&t=42", "https://youtu.be/dQw4w9WgXcQ?t=42"],
  ["https://music.youtube.com/watch?v=abc&si=x", "https://music.youtube.com/watch?v=abc"],
  ["https://www.youtube.com/results?search_query=cats&sp=EgIQAQ%253D%253D", "https://www.youtube.com/results?search_query=cats&sp=EgIQAQ%253D%253D"],
]);

check("Spotify loses si", [
  ["https://open.spotify.com/track/4uLU6h?si=abc123", "https://open.spotify.com/track/4uLU6h"],
  ["https://open.spotify.com/track/4uLU6h?si=a&context=spotify%3Aplaylist%3A1", "https://open.spotify.com/track/4uLU6h?context=spotify%3Aplaylist%3A1"],
]);

check("Amazon products get the short address", [
  ["https://www.amazon.es/Some-Title-Ca%C3%B1a/dp/B0ABCDEFGH/ref=sr_1_1?crid=X&keywords=a&qid=1&tag=me-21", "https://www.amazon.es/dp/B0ABCDEFGH"],
  ["https://www.amazon.com/gp/product/B0ABCDEFGH?ref_=x&pd_rd_i=y", "https://www.amazon.com/dp/B0ABCDEFGH"],
  ["https://www.amazon.co.uk/gp/aw/d/B0ABCDEFGH/", "https://www.amazon.co.uk/dp/B0ABCDEFGH"],
  ["https://www.amazon.es/-/en/Title/dp/B0ABCDEFGH?th=1&psc=1&smid=A1&sr=8-1#customerReviews", "https://www.amazon.es/-/en/dp/B0ABCDEFGH?th=1&psc=1&smid=A1#customerReviews"],
]);

check("Amazon searches keep what was searched", [
  ["https://www.amazon.es/s?k=usb+c&rh=n%3A1%2Cp_36%3A-5000&s=price-asc-rank&page=2&crid=X&sprefix=usb&ref=nb_sb_noss&qid=1", "https://www.amazon.es/s?k=usb+c&rh=n%3A1%2Cp_36%3A-5000&s=price-asc-rank&page=2"],
]);

checkUntouched("other Amazon sites are not products", ["https://aws.amazon.com/x/dp/B0ABCDEFGH?tag=1"]);

check("Google keeps the search, the page and the filters", [
  ["https://www.google.com/search?q=red+shoes&sca_esv=1&ei=2&ved=3&oq=red&gs_lp=4&sclient=gws&udm=2&tbs=qdr:w&start=10", "https://www.google.com/search?q=red+shoes&udm=2&tbs=qdr:w&start=10"],
  ["https://www.google.co.uk/search?q=a&sourceid=chrome&ie=UTF-8", "https://www.google.co.uk/search?q=a&ie=UTF-8"],
  ["https://www.google.es/maps/place/Madrid/@40.4,-3.7,12z?entry=ttu&g_ep=abc&hl=es", "https://www.google.es/maps/place/Madrid/@40.4,-3.7,12z?hl=es"],
]);

checkUntouched("Google parameters that change the page stay", [
  "https://www.google.com/search?q=a&si=panel&stick=panel",
  "https://www.google.com/url?q=https://example.com/&sa=D&usg=x&ved=y",
]);

checkUntouched("short links are not resolved", ["https://bit.ly/3abc", "https://t.co/abc", "https://amzn.eu/d/abc"]);

check("X loses the share marks only in posts", [
  ["https://x.com/user/status/123?s=20&t=abc", "https://x.com/user/status/123"],
  ["https://x.com/search?q=cats&s=20", "https://x.com/search?q=cats&s=20"],
]);

test("text that is not a web link gives nothing", () => {
  const texts = ["", "hello", "example.com/a?utm_source=x", "https://", "http://a b", "chrome://extensions/", "about:blank", "javascript:alert(1)", "mailto:a@example.com", "file:///tmp/a.html"];
  for (const text of texts) assert.equal(cleanUrl(text), undefined, text);
});

test("extra parameters go too, with an optional * at the end", () => {
  const link = "https://example.com/?ref=a&promo_one=b&promo=c&Reference=d&id=1";
  assert.equal(cleanUrl(link, ["Ref", "promo_*"]), "https://example.com/?promo=c&Reference=d&id=1");
});

test("the list of extra parameters is read from what was typed", () => {
  assert.deepEqual(parseParams(" ref\n?from=home, promo_*  REF\n\n&x "), ["ref", "from", "promo_*", "x"]);
  assert.deepEqual(parseParams("* ** , \n"), []);
});
