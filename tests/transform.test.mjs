// Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const rules = JSON.parse(read("decluttering_rules.json"));

function runAt(iso, options = {}, tz = "Europe/Brussels", data = rules) {
  class FixedDate extends Date { constructor() { super(iso); } }
  const run = new Function("Date", `${read("src/transform.js")}; return run;`)(FixedDate);
  return run({ data, trmnl: { user: { time_zone_iana: tz }, plugin_settings: { custom_fields_values: options } } });
}
const idAt = (iso, rotation, tz) => Number(runAt(iso, { rotation }, tz).counter.split("/")[0]);

test("rule list is complete and fits the screen", () => {
  assert.deepEqual(rules.map((r) => r.id), Array.from({ length: 50 }, (_, i) => i + 1));
  const drawn = new Set([...read("src/shared.liquid").matchAll(/when "(\w+)"/g)].map((m) => m[1]));
  for (const r of rules) {
    assert.ok(drawn.has(r.glyph), `rule ${r.id}: no drawing "${r.glyph}"`);
    for (const lang of ["en", "fr", "nl"]) {
      const { title, text } = r[lang];
      assert.ok(title && title.length <= 40, `rule ${r.id} ${lang} title`);
      assert.ok(text && text.length <= 140, `rule ${r.id} ${lang} text`);
      assert.doesNotMatch(title + text, /[<>]/);
    }
  }
});

test("daily matches the worked examples and changes at local midnight", () => {
  assert.equal(idAt("2026-12-26T12:00:00Z", "daily"), 10);
  assert.equal(idAt("2027-01-01T12:00:00Z", "daily"), 16);
  assert.equal(idAt("2026-12-26T22:59:59Z", "daily"), 10);
  assert.equal(idAt("2026-12-26T23:00:00Z", "daily"), 11);
  assert.equal(idAt("2026-12-26T23:00:00Z", "daily", "America/New_York"), 10);
  // Day after each clock change: summer midnight is 22:00Z, winter midnight 23:00Z
  assert.equal(idAt("2027-03-28T22:00:00Z", "daily"), idAt("2027-03-28T21:59:59Z", "daily") + 1);
  assert.equal(idAt("2027-10-31T23:00:00Z", "daily"), idAt("2027-10-31T22:59:59Z", "daily") + 1);
});

test("50 days show all 50 rules", () => {
  const ids = Array.from({ length: 50 }, (_, i) => idAt(new Date(Date.UTC(2027, 2, 1 + i, 12)).toISOString(), "daily"));
  assert.equal(new Set(ids).size, 50);
});

test("hourly, weekly and monthly change at their own boundary only", () => {
  const next = (id) => (id % 50) + 1;
  assert.equal(idAt("2027-01-05T10:59:00Z", "hourly"), idAt("2027-01-05T10:00:00Z", "hourly"));
  assert.equal(idAt("2027-01-05T11:00:00Z", "hourly"), next(idAt("2027-01-05T10:59:00Z", "hourly")));
  // Sunday 3 January 2027 to Monday 4 January
  assert.equal(idAt("2027-01-03T22:59:00Z", "weekly"), idAt("2026-12-28T12:00:00Z", "weekly"));
  assert.equal(idAt("2027-01-03T23:00:00Z", "weekly"), next(idAt("2027-01-03T22:59:00Z", "weekly")));
  assert.equal(idAt("2026-12-31T22:59:00Z", "monthly"), 12);
  assert.equal(idAt("2026-12-31T23:00:00Z", "monthly"), 13);
});

test("dates before 2026 still give a rule", () => assert.equal(idAt("2025-12-31T12:00:00Z", "daily"), 50));

test("language and illustration options", () => {
  const at = "2026-12-26T12:00:00Z";
  const both = runAt(at, { language: "nl", second_language: "fr", illustration: true });
  assert.equal(both.main.title, "Gebruik het of laat het los");
  assert.equal(both.second.title, "Utilise-le ou laisse-le partir");
  assert.equal(both.header, "Regel van de dag");
  assert.equal(both.glyph, "feather");
  assert.equal(runAt(at, { language: "en", second_language: "none" }).second, null);
  assert.equal(runAt(at, { language: "en", second_language: "en" }).second, null);
  for (const off of [false, "false"]) assert.equal(runAt(at, { illustration: off }).glyph, null);
});

test("a failed download is an error, not a blank screen", () => assert.throws(() => runAt("2026-12-26T12:00:00Z", {}, "UTC", "Not found"), /No rules received/));
