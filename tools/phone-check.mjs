// Phone check: opens the heavy scenes in a phone-sized Chrome (headless, no extra packages) and reads the memory log of the page (memlog.js).
// It fails when a scene holds more than the limits below, or when closing does not give the memory back, or the scene does not open at all.
//
//   node tools/phone-check.mjs            (about 4 minutes)
//   node tools/phone-check.mjs --only=rover   (one scene, by a word of its name)
//   node tools/phone-check.mjs --visits=5     (more openings per scene: a slow leak shows better)
//   node tools/phone-check.mjs --keep     (keeps the window open at the end of a failure: Chrome is not closed)
//
// Needs Chrome or Edge on the computer and Node 22 or newer. Run by hand (it is not part of `node --test`).
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = fileURLToPath(new URL("../web/", import.meta.url));
const LIMITS = {
  // what a scene may hold on a phone (the Moon base had geo 984 / tex 68 / texMB 104 when an iPhone 13 closed the page; since then 37 MB)
  "moonbase-live": { geo: 1300, tex: 80, prog: 70, texMB: 60 },
};
const VISITS = 3; // the same scene one after the other: the numbers of the 3rd opening must not be bigger than the 1st (a leak)
const CHROME = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!CHROME) (console.error("no Chrome or Edge found (set CHROME=path)"), process.exit(2));

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([/\\])+/, "");
  const file = join(WEB, path === "" ? "index.html" : path);
  if (!file.startsWith(WEB) || !existsSync(file)) return (res.writeHead(404), res.end());
  try {
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(500), res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

const profile = mkdtempSync(join(tmpdir(), "phonecheck-"));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--headless=new", "--no-first-run", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = false;
const fail = (m) => ((failed = true), console.log(`  FAIL  ${m}`));

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(500);
  }
  throw new Error("Chrome did not start");
}
const ws = new WebSocket(await connect());
await new Promise((r) => (ws.onopen = r));
let id = 0;
const snapChunks = [];
const scriptUrls = new Map();
const waiting = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && waiting.has(d.id)) (waiting.get(d.id)(d), waiting.delete(d.id));
  if (d.method === "HeapProfiler.addHeapSnapshotChunk") snapChunks.push(d.params.chunk);
  if (d.method === "Debugger.scriptParsed") scriptUrls.set(d.params.scriptId, d.params.url.split("/").pop());
};
const send = (method, params = {}) => new Promise((r) => (waiting.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
const run = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "script error");
  return r.result?.result?.value;
};
const goto = async (url) => {
  await send("Page.navigate", { url });
  await sleep(1500);
  for (let i = 0; i < 60 && (await run("document.readyState")) !== "complete"; i++) await sleep(500);
};

// a phone: 375 x 812, touch, the user agent of a phone (the scenes read the size of the window)
await send("Page.enable");
await send("Debugger.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 3, mobile: true });
await send("Emulation.setUserAgentOverride", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1" });

// --timers: remember where every timer was made; after closing a scene the ones still waiting are printed (a timer keeps its whole scene alive)
if (process.argv.includes("--timers"))
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `(() => {
      const live = (window.__timers = new Map());
      const wrap = (name, repeat) => {
        const orig = window[name];
        window[name] = (fn, ms, ...rest) => {
          const where = new Error().stack.split("\\n").slice(2, 4).map((l) => l.trim().replace(/^at /, "")).join(" <- ");
          const id = orig(typeof fn === "function" ? (...a) => (repeat || live.delete(id), fn(...a)) : fn, ms, ...rest);
          live.set(id, { name, ms, where });
          return id;
        };
      };
      wrap("setTimeout", false);
      wrap("setInterval", true);
      for (const n of ["clearTimeout", "clearInterval"]) {
        const orig = window[n];
        window[n] = (id) => (live.delete(id), orig(id));
      }
    })()`,
  });

// the state of a player who has the Moon base (the same as when testing by hand)
const SAVE = (() => {
  const now = Date.now();
  const rk = { payloadT: 27, stages: [{ engine: "F1", count: 3, propT: 1495 }, { engine: "RL10", count: 1, propT: 120 }] };
  return JSON.stringify({
    xp: 0,
    profile: { name: "T" },
    sims: {
      rocket: { projects: [{ id: "r1", name: "R1", mission: "moon", t: now, design: rk }], last: rk, done: { moon: now }, built: { moon: rk }, stars: { moon: 2 } },
      satellite: { done: { moon: now }, stars: { moon: 3 } },
      rover: { done: { moon: now }, stars: { moon: 3 } },
      moonbase: { done: { camp: now }, stars: { camp: 3 } },
      control: {
        survey: { moon: "shackleton" },
        delivered: { moon: { relay: 1, rover: 1, crew: 4, modules: 2, solar: 120, battery: 1000, supply: 30, reactor: 1, mine: 1, ltv: 1, greenhouse: 1 } },
        base: { moon: { energy: 70, air: 90, health: 95, day: 3, supplyLeft: 27, log: [] } },
        t: now,
      },
    },
  });
})();

const parse = (line) => {
  const n = (k) => Number(new RegExp(`\\b${k} (\\d+)`).exec(line)?.[1] ?? NaN);
  return { geo: n("geo"), tex: n("tex"), prog: n("prog"), texMB: n("texMB"), heap: n("heap") };
};
const peak = (rows) => rows.map(parse).reduce((a, r) => Object.fromEntries(Object.keys(r).map((k) => [k, Math.max(a[k] ?? 0, Number.isNaN(r[k]) ? 0 : r[k])])), {});

// the scenes: the Moon base live view (tab "Basis") and the cards of the workshops (tab "Werkstatt"; a card opens the scene on a phone)
const SCENES = [
  { id: "moonbase-live", label: "Moon base (live view)", tab: 1, open: "live", visits: VISITS, wait: 22000 },
  { id: "rocket", label: "Rocket workshop", tab: 3, card: "Raketen-Werkstatt", visits: 2, wait: 9000 },
  { id: "workshop", label: "Satellite workshop", tab: 3, card: "Satelliten-Werkstatt", visits: 2, wait: 9000 },
  { id: "workshop", label: "Rover workshop", tab: 3, card: "Rover-Werkstatt", visits: 2, wait: 9000 },
  { id: "station", label: "Space station", tab: 3, card: "Raumstation", visits: 2, wait: 9000 },
  { id: "moonbase", label: "Moon base workshop", tab: 3, card: "Mondbasis", visits: 2, wait: 15000 },
  // scenes that the game starts from a flow (the greenhouse from a card of the base, the relay and the landing site from Mission Control): started here directly
  { id: "greenhouse", label: "Greenhouse inside", tab: 1, run: `import("./greenhouse3d.js").then((m) => m.openGreenhouseIsland("de", { onClose() {} }))`, closeSel: ".island-close", visits: 2, wait: 8000 },
  { id: "relay", label: "Relay satellite scene", tab: 1, run: `import("./surveyscene.js").then((m) => m.playRelay({ lang: "de", world: "moon", story: { k: "Test", t: "Relay", l: [] }, onDone() {} }))`, closeSel: ".survey-skip", visits: 2, wait: 8000 },
  { id: "survey", label: "Landing site scene", tab: 1, run: `import("./surveyscene.js").then((m) => m.playSurvey({ lang: "de", world: "moon", onChoose() {} }))`, closeSel: ".survey-skip", visits: 2, wait: 8000 },
  // the Big Bang film of the first visit (about 38 s: the plasma, the flash and the web of gas are all in the first 30 s)
  { id: "bigbang", label: "Big Bang film", tab: 1, run: `import("./bigbangfilm.js").then((m) => m.playBigBang({ lang: "de" }))`, closeSel: ".bb-skip", visits: 2, wait: 46000 },
];
const DEFAULT_LIMITS = { geo: 1500, tex: 90, prog: 80 };
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const moreVisits = Number(process.argv.find((a) => a.startsWith("--visits="))?.slice(9)) || 0;
if (moreVisits) for (const sc of SCENES) sc.visits = moreVisits;

// a heap snapshot to "what is held": the number and the size of the objects by kind and name (e.g. "object Mesh", "closure onResize")
function summarizeSnapshot(j) {
  const { node_fields: nf, node_types: nt } = j.snapshot.meta;
  const n = nf.length, iT = nf.indexOf("type"), iN = nf.indexOf("name"), iS = nf.indexOf("self_size");
  const types = nt[0], out = new Map();
  for (let i = 0; i < j.nodes.length; i += n) {
    const type = types[j.nodes[i + iT]];
    if (type === "hidden" || type === "synthetic" || type === "code" || type === "number") continue;
    const name = type === "string" || type === "concatenated string" ? "(string)" : j.strings[j.nodes[i + iN]].slice(0, 60);
    const key = `${type} ${name}`;
    const e = out.get(key) ?? { count: 0, size: 0 };
    e.count++;
    e.size += j.nodes[i + iS];
    out.set(key, e);
  }
  return out;
}
function printHeapDiff(a, b) {
  const rows = [];
  for (const [k, e] of b) {
    const o = a.get(k) ?? { count: 0, size: 0 };
    if (e.count - o.count > 0) rows.push({ k, dc: e.count - o.count, ds: e.size - o.size });
  }
  console.log("  what grew between the first and the last visit (by count):");
  for (const r of rows.sort((x, y) => y.dc - x.dc).slice(0, 25)) console.log(`    +${String(r.dc).padStart(6)}  ${(r.ds / 1024).toFixed(0).padStart(7)} KB  ${r.k}`);
  console.log("  by size:");
  for (const r of rows.sort((x, y) => y.ds - x.ds).slice(0, 12)) console.log(`    +${String(r.dc).padStart(6)}  ${(r.ds / 1024).toFixed(0).padStart(7)} KB  ${r.k}`);
}

// who holds the leftovers: for every "Mesh" in the snapshot the shortest way from the root of the heap, grouped by the first hops
function printRetainers(j) {
  const m = j.snapshot.meta, nf = m.node_fields, ef = m.edge_fields, n = nf.length, e = ef.length;
  const iT = nf.indexOf("type"), iN = nf.indexOf("name"), iE = nf.indexOf("edge_count");
  const eT = ef.indexOf("type"), eN = ef.indexOf("name_or_index"), eTo = ef.indexOf("to_node");
  const etypes = m.edge_types[0], ntypes = m.node_types[0];
  const N = j.nodes.length / n;
  const first = new Int32Array(N + 1);
  for (let i = 0, k = 0; i < N; i++) ((first[i] = k), (k += j.nodes[i * n + iE]));
  first[N] = j.edges.length / e;
  const parent = new Int32Array(N).fill(-1), via = new Array(N), seen = new Uint8Array(N);
  const queue = [0];
  seen[0] = 1;
  for (let h = 0; h < queue.length; h++) {
    const u = queue[h];
    for (let k = first[u]; k < first[u + 1]; k++) {
      const type = etypes[j.edges[k * e + eT]];
      if (type === "weak" || type === "shortcut") continue;
      const v = j.edges[k * e + eTo] / n;
      if (seen[v]) continue;
      seen[v] = 1;
      parent[v] = u;
      via[v] = type === "element" || type === "hidden" ? `[${j.edges[k * e + eN]}]` : j.strings[j.edges[k * e + eN]];
      queue.push(v);
    }
  }
  const lf = m.location_fields ?? [];
  const where = new Map();
  if (lf.length && j.locations)
    for (let k = 0; k < j.locations.length; k += lf.length) where.set(j.locations[k + lf.indexOf("object_index")] / n, `${scriptUrls.get(String(j.locations[k + lf.indexOf("script_id")])) ?? j.locations[k + lf.indexOf("script_id")]}:${j.locations[k + lf.indexOf("line")] + 1}`);
  const label = (i) => `${ntypes[j.nodes[i * n + iT]] === "object" ? "" : ntypes[j.nodes[i * n + iT]] + ":"}${j.strings[j.nodes[i * n + iN]].slice(0, 28)}${where.has(i) ? "@" + where.get(i) : ""}`;
  const groups = new Map(), deep = new Map();
  for (let i = 0; i < N; i++) {
    if (!seen[i] || j.strings[j.nodes[i * n + iN]] !== "Mesh" || ntypes[j.nodes[i * n + iT]] !== "object") continue;
    const path = [];
    for (let v = i; parent[v] >= 0 && path.length < 40; v = parent[v]) path.push(`${label(parent[v])}.${via[v]}`);
    path.reverse();
    const key = path.slice(0, 9).join(" > ");
    if (!deep.has(key)) deep.set(key, path.slice(8, 26).join(" > "));
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  console.log("  who holds the Meshes (shortest path from the root, first 9 hops, by number of Meshes):");
  for (const [k, c] of [...groups].sort((x, y) => y[1] - x[1]).slice(0, 6)) console.log(`    ${c}  ${k}\n       ... ${deep.get(k)}`);
}

async function visitScene(sc, visit) {
  // the first visit loads the page; the next ones open the scene again in the SAME page (a player does that: the leaks show only here)
  if (visit === 1) {
    await goto(`${base}?hero=0&neu=${sc.id}`);
    await run(`localStorage.clear(); localStorage.setItem("explorer", ${JSON.stringify(SAVE)}); localStorage.setItem("sims-tab", "${sc.tab}"); true`);
    await goto(`${base}?hero=0&neu=${sc.id}`);
    await sleep(6000);
  } else {
    await run(`localStorage.removeItem("memlog"); localStorage.setItem("sims-tab", "${sc.tab}"); true`);
  }
  const opened = await run(`(async () => {
    const w = (ms) => new Promise((r) => setTimeout(r, ms));
    const click = (re, sel = "button") => [...document.querySelectorAll(sel)].find((b) => re.test(b.textContent.trim()))?.click();
    click(/Mein Universum/); await w(1500);
    click(/Simulationen/, "[role=tab],button"); await w(2000);
    click(/Überspringen|Skip/);
    ${
      sc.run
        ? `await ${sc.run}; return "ok";`
        : sc.open === "live"
        ? `const see = document.querySelector(".sims-see"); if (!see) return "no .sims-see button"; see.click(); return "ok";`
        : `const card = [...document.querySelectorAll(".sims-card")].find((b) => b.textContent.includes(${JSON.stringify(sc.card)})); if (!card) return "no card ${sc.card}"; card.click(); return "ok";`
    }
  })()`);
  if (opened !== "ok") return { error: `could not open (${opened})` };
  // the scene builds in steps and a slow computer blocks the page for seconds: wait until it has written enough lines, then let it run a while
  const mine = (l) => new RegExp(` ${sc.id} `).test(l);
  for (let i = 0; i < 60; i++) {
    await sleep(1000);
    const n = JSON.parse((await run(`localStorage.getItem("memlog") ?? "[]"`)) || "[]").filter(mine).length;
    if (n >= 6) break;
  }
  await sleep(sc.wait / 2);
  const rows = JSON.parse((await run(`localStorage.getItem("memlog") ?? "[]"`)) || "[]").filter((l) => l.includes(` ${sc.id} `) || l.includes(` ${sc.id}\n`) || new RegExp(` ${sc.id}( |$)`).test(l));
  const opening = await run(`localStorage.getItem("memlog-open")`);
  if (rows.length < 3) console.log("  debug: log =", JSON.stringify((JSON.parse((await run(`localStorage.getItem(\"memlog\") ?? \"[]\"`)) || "[]").slice(-4))), "| island:", await run(`!!document.querySelector(\".island\")`), "| canvases:", await run(`document.querySelectorAll(\"canvas\").length`), "| text:", (await run(`document.body.innerText.slice(0, 160).replace(/\\s+/g, \" \")`)));
  await run(`document.querySelector(${JSON.stringify(sc.closeSel ?? ".island-close")})?.click(); true`);
  await sleep(6000); // (the small 3D pictures of the workshops end their loop only 4 seconds after they left the page)
  const marker = await run(`localStorage.getItem("memlog-open")`);
  // the JS memory after a forced clean-up (what stays here is held by something: a leak, not a late garbage collector)
  await send("HeapProfiler.collectGarbage");
  await send("HeapProfiler.collectGarbage");
  const usage = (await send("Runtime.getHeapUsage")).result;
  if (process.argv.includes("--timers")) {
    // the frames asked for in the next second, by the name of the function (a loop that goes on after closing shows here)
    const frames = await run(`new Promise((done) => {
      const orig = window.requestAnimationFrame, names = {};
      window.requestAnimationFrame = (fn) => ((names[fn.name || "(anonymous)"] = (names[fn.name || "(anonymous)"] ?? 0) + 1), orig(fn));
      setTimeout(() => ((window.requestAnimationFrame = orig), done(names)), 1500);
    })`);
    console.log("  frames asked for in 1.5 s after closing:", JSON.stringify(frames));
  }
  if (process.argv.includes("--timers")) {
    const list = await run(`[...window.__timers.values()].filter((t) => /moonbase|workshop|rocket|station|surveyscene|greenhouse/.test(t.where)).map((t) => t.name + " " + t.ms + " " + t.where)`);
    console.log("  timers still waiting after closing:", JSON.stringify(list, null, 1));
  }
  let snap = null;
  if (process.argv.includes("--heap") && (visit === 1 || visit === sc.visits)) {
    snapChunks.length = 0;
    await send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });
    const raw = JSON.parse(snapChunks.join(""));
    snap = summarizeSnapshot(raw);
    if (visit === sc.visits) printRetainers(raw);
    snapChunks.length = 0;
  }
  return { rows, opening, marker, snap, kept: Math.round((usage?.usedSize ?? 0) / 1048576) };
}

const results = new Map();
try {
  console.log(`Phone check on ${CHROME.split(/[/\\]/).pop()}, 375 x 812`);
  for (const sc of SCENES) {
    if (only && !sc.label.toLowerCase().includes(only.toLowerCase())) continue;
    console.log(`${sc.label}`);
    const lim = { ...DEFAULT_LIMITS, ...(LIMITS[sc.id] ?? {}) };
    const peaks = [];
    const snaps = [];
    for (let visit = 1; visit <= sc.visits; visit++) {
      const r = await visitScene(sc, visit);
      if (r.error) {
        fail(`${sc.label}, visit ${visit}: ${r.error}`);
        break;
      }
      if (r.rows.length < 3) {
        fail(`${sc.label}, visit ${visit}: only ${r.rows.length} log lines (the scene did not open, or has no memory log)`);
        break;
      }
      const p = peak(r.rows);
      p.kept = r.kept;
      if (r.snap) snaps.push(r.snap);
      peaks.push(p);
      console.log(`  visit ${visit}: geo ${p.geo}  tex ${p.tex}  prog ${p.prog}${p.texMB ? `  texMB ${p.texMB}` : ""}  heap ${p.heap || "?"} MB  after clean-up ${p.kept} MB`);
      for (const k of Object.keys(lim)) if (p[k] > lim[k]) fail(`${sc.label}, visit ${visit}: ${k} ${p[k]} is over the limit ${lim[k]}`);
      if (r.marker) fail(`${sc.label}, visit ${visit}: still marked as open after closing (${r.marker})`);
    }
    if (snaps.length === 2) printHeapDiff(snaps[0], snaps[1]);
    if (peaks.length === sc.visits && peaks.length > 1) {
      const [a, c] = [peaks[0], peaks[peaks.length - 1]];
      for (const k of ["geo", "tex", "prog"]) if (c[k] > a[k] * 1.15 + 5) fail(`${sc.label}: leak, ${k} grew from ${a[k]} (1st visit) to ${c[k]} (last visit)`);
      if (c.kept > a.kept * 1.25 + 15) fail(`${sc.label}: leak, the JS memory after a clean-up grew from ${a.kept} to ${c.kept} MB`);
    }
  }
} catch (e) {
  fail(`error: ${e.message}`);
} finally {
  if (!(failed && process.argv.includes("--keep"))) {
    ws.close();
    chrome.kill();
    await sleep(500);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {}
  }
  server.close();
}
console.log(failed ? "\nPHONE CHECK FAILED" : "\nPHONE CHECK OK");
process.exit(failed ? 1 : 0);
