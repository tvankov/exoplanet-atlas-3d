// Tests of the discoveries of the day (web/data/daily.json): every entry has its texts in all four languages of the page, the quiz has the
// same number of answers and the same right answer in each language, and no text has a long dash.
// Run with: node --test tests/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const daily = JSON.parse(readFileSync(new URL("../web/data/daily.json", import.meta.url), "utf8"));
const LANGS = ["en", "de", "ja", "bg"];
const FIELDS = ["title", "text", "q", "options", "answer", "explain"];

test("every discovery of the day has all four languages, with the same quiz", () => {
  assert.ok(daily.entries.length > 0);
  for (const e of daily.entries) {
    for (const lang of LANGS) {
      const t = e[lang];
      assert.ok(t, `${e.id} has ${lang}`);
      for (const f of FIELDS) assert.ok(t[f] !== undefined && t[f] !== "", `${e.id}.${lang}.${f} is there`);
      assert.equal(t.options.length, e.en.options.length, `${e.id}.${lang} has as many answers as en`);
      assert.equal(t.answer, e.en.answer, `${e.id}.${lang} has the same right answer as en`);
      assert.ok(!JSON.stringify(t).includes("—"), `${e.id}.${lang} has no long dash`);
    }
  }
});

test("the Japanese and Bulgarian texts of the day are not English left over", () => {
  for (const e of daily.entries)
    for (const lang of ["ja", "bg"]) {
      assert.notEqual(e[lang].text, e.en.text, `${e.id}.${lang}.text is translated`);
      assert.ok(!/[a-z]{4,} [a-z]{4,} [a-z]{4,}/.test(e[lang].text), `${e.id}.${lang}.text has no English sentence in it`);
    }
});
