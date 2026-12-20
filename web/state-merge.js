// Merging the explorer's log of this browser with the one of the account (see auth.js). A pure function, so that it can be tested without a
// browser (tests/state-merge.test.mjs). The rule is "keep everything that either side has": lists are joined, the higher of two counters wins,
// a mission that is finished on one side is finished. XP are the higher of the two: they cannot be added up, because the server cannot tell
// which part of them both sides already hold. Whoever uses two devices at the same time can therefore lose the XP of one of them; the badges,
// the favourites and the ones counted by the missions are not lost.

import { mergeProfile, mergeLast } from "./profile.js";
import { mergeNotes, mergeCollections } from "./journal-data.js";

const HISTORY_MAX = 12;
const text = (x) => typeof x === "string" && x.length > 0 && x.length < 200;
const number = (x) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
const list = (x) => (Array.isArray(x) ? x : []);

// two lists of { name, t }: every name once, the newest entry of it, the newest first
function joinByName(a, b) {
  const byName = new Map();
  for (const item of [...list(a), ...list(b)]) {
    if (!item || !text(item.name)) continue;
    const old = byName.get(item.name);
    if (!old || number(item.t) > number(old.t)) byName.set(item.name, { name: item.name, t: number(item.t) });
  }
  return [...byName.values()].sort((x, y) => y.t - x.t);
}

function mergeProgress(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    const x = a?.[id];
    const y = b?.[id];
    if (!x || !y) {
      out[id] = x ?? y;
    } else if (number(x.period) !== number(y.period)) {
      out[id] = number(x.period) > number(y.period) ? x : y; // the newer period counts, the older one is over
    } else {
      out[id] = { period: x.period, n: Math.max(number(x.n), number(y.n)), ids: [...new Set([...list(x.ids), ...list(y.ids)])] };
    }
  }
  return out;
}

function mergeTotals(a = {}, b = {}) {
  const out = {};
  for (const key of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    const x = a?.[key];
    const y = b?.[key];
    if (Array.isArray(x) || Array.isArray(y)) out[key] = [...new Set([...list(x), ...list(y)])];
    else out[key] = Math.max(number(x), number(y));
  }
  return out;
}

// The simulations (sims.js): per simulation, the saved projects joined by their id (the newer one wins), the challenges done (the earlier
// time wins), and the last design of the side that was changed last.
const PROJECTS_MAX = 20;
export function mergeSims(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    let x = a?.[id] ?? {}; // (let: a reset of mission control takes one side for both, below)
    let y = b?.[id] ?? {};
    if (id === "control") {
      // the missions were started again on one side (the button of Mission Control, resetAt) after the other side last changed: the progress
      // of the other side is older than the reset and must not come back
      const rx = number(x.resetAt);
      const ry = number(y.resetAt);
      const fresh = rx > ry && rx >= number(y.t) ? x : ry > rx && ry >= number(x.t) ? y : null;
      if (fresh) [x, y] = [fresh, { ...fresh, custom: [...list(x.custom), ...list(y.custom)], removed: [...list(x.removed), ...list(y.removed)] }];
      // mission control: what has been delivered only grows (the higher of two counts), and the flights with it
      const del = {};
      for (const w of new Set([...Object.keys(x.delivered ?? {}), ...Object.keys(y.delivered ?? {})])) {
        del[w] = {};
        for (const k of new Set([...Object.keys(x.delivered?.[w] ?? {}), ...Object.keys(y.delivered?.[w] ?? {})])) del[w][k] = Math.max(number(x.delivered?.[w]?.[k]), number(y.delivered?.[w]?.[k]));
      }
      const base = {}; // the reports of a base: the side that has lived longer there (more days) counts
      for (const w of new Set([...Object.keys(x.base ?? {}), ...Object.keys(y.base ?? {})])) base[w] = number(x.base?.[w]?.day) >= number(y.base?.[w]?.day) ? x.base?.[w] ?? y.base?.[w] : y.base?.[w];
      // the own missions: joined by id (the newer wins); one that was deleted on either side stays deleted
      const removed = [...new Set([...list(x.removed), ...list(y.removed)])];
      const byId = new Map();
      for (const k of [...list(x.custom), ...list(y.custom)]) {
        if (!k || !text(k.id) || removed.includes(k.id)) continue;
        const old = byId.get(k.id);
        if (!old || number(k.t) >= number(old.t)) byId.set(k.id, k);
      }
      const custom = [...byId.values()].sort((p, q) => number(q.t) - number(p.t)).slice(0, 12);
      out[id] = { delivered: del, base, custom, removed, loading: (number(x.t) >= number(y.t) ? x : y).loading ?? {}, roverPick: (number(x.t) >= number(y.t) ? x : y).roverPick ?? {}, rocketPick: (number(x.t) >= number(y.t) ? x : y).rocketPick ?? {}, away: awayMerge(x.away, y.away), survey: { ...(x.survey ?? {}), ...(y.survey ?? {}) }, layout: layoutMerge(x, y), resetAt: Math.max(number(x.resetAt), number(y.resetAt)), t: Math.max(number(x.t), number(y.t)) };
      continue;
    }
    const byId = new Map();
    for (const p of [...list(x.projects), ...list(y.projects)]) {
      if (!p || !text(p.id)) continue;
      const old = byId.get(p.id);
      if (!old || number(p.t) > number(old.t)) byId.set(p.id, p);
    }
    const done = {};
    for (const k of new Set([...Object.keys(x.done ?? {}), ...Object.keys(y.done ?? {})])) {
      const v = [x.done?.[k], y.done?.[k]].map(number).filter((n) => n > 0);
      done[k] = v.length ? Math.min(...v) : 0;
    }
    const stars = {}; // the stars of a challenge: the best of both sides
    for (const k of new Set([...Object.keys(x.stars ?? {}), ...Object.keys(y.stars ?? {})])) {
      stars[k] = Math.min(3, Math.max(number(x.stars?.[k]), number(y.stars?.[k])));
    }
    const newer = number(x.t) >= number(y.t) ? x : y;
    const older = newer === x ? y : x;
    const built = { ...(older.built ?? {}), ...(newer.built ?? {}) }; // the design that passed a mission, the newer side first
    const builtOf = { ...(older.builtOf ?? {}), ...(newer.builtOf ?? {}) }; // and which saved design it is
    out[id] = {
      projects: [...byId.values()].sort((p, q) => number(q.t) - number(p.t)).slice(0, PROJECTS_MAX),
      done,
      ...(Object.keys(stars).length ? { stars } : {}),
      ...(newer.last ? { last: newer.last } : {}),
      ...(Object.keys(built).length ? { built } : {}),
      ...(Object.keys(builtOf).length ? { builtOf } : {}),
      t: Math.max(number(x.t), number(y.t)),
    };
  }
  return out;
}

export function mergeState(local = {}, remote = {}) {
  const done = {};
  for (const id of new Set([...Object.keys(local.done ?? {}), ...Object.keys(remote.done ?? {})])) {
    done[id] = Math.max(number(local.done?.[id]), number(remote.done?.[id]));
  }
  const badges = new Map();
  for (const b of [...list(local.badges), ...list(remote.badges)]) {
    if (!b || !text(b.id)) continue;
    const old = badges.get(b.id);
    if (!old || number(b.t) < number(old.t)) badges.set(b.id, { id: b.id, t: number(b.t) });
  }
  const profile = mergeProfile(local.profile, remote.profile);
  const last = mergeLast(local.last, remote.last);
  const notes = mergeNotes(local.notes, remote.notes);
  const collections = mergeCollections(local.collections, remote.collections);
  const sims = mergeSims(local.sims, remote.sims);
  return {
    ...(Object.keys(sims).length ? { sims } : {}),
    ...(Object.keys(notes).length ? { notes } : {}),
    ...(collections.length ? { collections } : {}),
    ...(profile ? { profile } : {}),
    ...(last ? { last } : {}),
    favourites: joinByName(local.favourites, remote.favourites),
    history: joinByName(local.history, remote.history).slice(0, HISTORY_MAX),
    progress: mergeProgress(local.progress, remote.progress),
    done,
    total: mergeTotals(local.total, remote.total),
    xp: Math.max(number(local.xp), number(remote.xp)),
    badges: [...badges.values()],
  };
}

// the rockets on their way home: the later return time of each wins
// where the player put the parts of a base: per programme the newer side wins as a whole (so that "reset" also wins), numbers only
function layoutMerge(x, y) {
  const newer = Number(x.t) >= Number(y.t) ? [y, x] : [x, y];
  const out = {};
  for (const side of newer) {
    for (const [prog, parts] of Object.entries(side.layout ?? {})) {
      const clean = {};
      for (const [k, v] of Object.entries(parts ?? {})) {
        if (v && Number.isFinite(v.x) && Number.isFinite(v.z)) clean[k] = { x: v.x, z: v.z, ry: Number.isFinite(v.ry) ? v.ry : 0 };
      }
      out[prog] = clean;
    }
  }
  return out;
}

function awayMerge(a = {}, b = {}) {
  const out = {};
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    const t = Math.max(Number(a?.[k]) || 0, Number(b?.[k]) || 0);
    if (t > Date.now() - 3600000) out[k] = t;
  }
  return out;
}
