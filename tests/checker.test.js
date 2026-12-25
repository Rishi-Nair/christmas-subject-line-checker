import { test } from "node:test";
import assert from "node:assert/strict";
import { check, compare, truncate, visibleLength } from "../js/checker.js";

const byId = (r, id) => r.checks.find((c) => c.id === id);

test("a clean, specific subject scores well", () => {
  const r = check("Order by 17 Dec for delivery before Christmas", "Plus free gift wrap on every order this week, while stock lasts.");
  assert.ok(r.score >= 75, `score ${r.score}`);
  assert.equal(byId(r, "spam").status, "pass");
  assert.equal(byId(r, "reason").status, "pass");
});

test("spam words, capitals and stacked exclamation marks are caught", () => {
  const r = check("FREE gifts!!! ACT NOW - 100% guaranteed");
  assert.equal(byId(r, "spam").status, "fail");
  assert.equal(byId(r, "shouting").status, "fail");
  assert.ok(r.score < 45);
});

test("spam words match whole words only", () => {
  assert.equal(byId(check("Carefree gifting for the whole family"), "spam").status, "pass");
  assert.equal(byId(check("Your free gift is inside"), "spam").status, "warn");
});

test("crowded festive phrases are flagged, curly apostrophes too", () => {
  assert.equal(byId(check("Merry Christmas from all of us"), "crowd").status, "warn");
  assert.equal(byId(check("’Tis the season for slippers"), "crowd").status, "warn");
});

test("emoji count as one character and more than one is flagged", () => {
  assert.equal(visibleLength("Gifts 🎁"), 7);
  assert.equal(visibleLength("👨‍👩‍👧"), 1);
  assert.equal(byId(check("Gifts 🎁 for everyone on your list"), "emoji").status, "pass");
  assert.equal(byId(check("🎄🎁 Gifts 🎅 for all"), "emoji").status, "warn");
});

test("length bands and phone truncation", () => {
  assert.equal(byId(check("A subject that fits on a phone screen"), "length").status, "pass");
  const long = "This subject line is far too long to fit in any inbox at all, honestly";
  assert.equal(byId(check(long), "length").status, "fail");
  const t = truncate(long, 40);
  assert.equal(visibleLength(t), 40);
  assert.ok(t.endsWith("…"));
  assert.equal(truncate("short"), "short");
});

test("preview text that repeats the subject fails", () => {
  assert.equal(byId(check("Gift guide", "gift guide"), "preview").status, "fail");
  assert.equal(byId(check("Gift guide"), "preview").status, "warn");
});

test("empty input and comparison", () => {
  assert.equal(check("").score, 0);
  const a = check("Last chance: 20% off ends at midnight", "Every gift in the shop, delivered before Christmas if you order today.");
  const b = check("MERRY CHRISTMAS!!! FREE STUFF");
  const c = compare(a, b);
  assert.equal(c.winner, "A");
  assert.match(c.text, /Version A scores \d+ points higher/);
  assert.equal(compare(a, a).winner, null);
});
