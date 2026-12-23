// Every name a module of the page takes from another must be there: a missing one stops the whole module in the browser (the Moon base
// and the station could not be opened when sunBall was gone from sunball.js), and nothing else in the tests loads those modules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..", "web");
const read = (f) => readFileSync(join(web, f), "utf8");
const bare = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

function exported(file) {
  const s = read(file).replace(/^export\s*\/\/.*\n/gm, "export "), names = new Set();
  for (const m of s.matchAll(/^export\s*\*\s*from\s*["']\.\/([^"'?]+)/gm)) for (const n of exported(m[1])) names.add(n);
  for (const m of s.matchAll(/^export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
  for (const m of s.matchAll(/^export\s+(?:const|let|var)\s+[^;\n]*/gm)) for (const n of m[0].matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=/g)) names.add(n[1]);
  for (const m of s.matchAll(/^export\s*\{([^}]*)\}/gm)) for (const n of bare(m[1])) names.add(n.split(/\s+as\s+/).pop());
  return names;
}

test("every named import between the page's modules exists", () => {
  const missing = [];
  for (const file of readdirSync(web).filter((f) => f.endsWith(".js"))) {
    const s = read(file);
    const wanted = [];
    for (const m of s.matchAll(/^import\s*(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*["']\.\/([^"'?]+)/gm)) wanted.push([m[2], bare(m[1].replace(/\/\/.*$/gm, ""))]);
    for (const m of s.matchAll(/\{([^{}]*)\}\s*=\s*await import\(["']\.\/([^"'?]+)["']\)/g)) wanted.push([m[2], bare(m[1])]);
    for (const [from, names] of wanted) {
      if (!existsSync(join(web, from))) continue;
      const has = exported(from);
      for (const n of names) {
        const name = n.split(/\s+as\s+|\s*:\s*/)[0];
        if (!has.has(name)) missing.push(`${file}: ${name} from ${from}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});
