// The clock of the base reports (basewatch-model.js): while the app is open and someone lives on a base, days pass there, and an incident is
// announced as a small message at the corner of the screen. Nothing runs while the app is closed or the tab is hidden.
import { running, fresh, advance, siteOf } from "./basewatch-model.js";

const PROGRAMMES = ["moon", "mars"];
let started = false;
let toastEl = null;
let toastTimer = 0;

function toast(text) {
  toastEl ??= Object.assign(document.createElement("div"), { className: "base-toast", role: "status" });
  toastEl.textContent = text;
  document.body.append(toastEl);
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 9000);
}

// text(programme, incidentId) gives the words for the message; it is asked again for every message, so a language change counts
export function startWatch(explorer, text) {
  if (started) return;
  started = true;
  const rest = new Map();
  let last = Date.now();
  setInterval(() => {
    const now = Date.now();
    const ms = Math.min(now - last, 60000);
    last = now;
    if (document.hidden) return; // the app is open, but nobody looks: no time passes
    for (const p of PROGRAMMES) {
      const sims = explorer.getState().sims ?? {};
      const have = sims.control?.delivered?.[p];
      if (!running(have)) continue;
      const state = { ...(sims.control?.base?.[p] ?? fresh(have)), rest: rest.get(p) ?? 0, site: siteOf(sims, p) };
      const { state: next, opened } = advance(state, have, ms);
      rest.set(p, next.rest);
      if (next.day === state.day) continue;
      const { rest: _r, site: _s, ...keep } = next;
      explorer.update((s) => {
        s.sims ??= {};
        s.sims.control ??= {};
        (s.sims.control.base ??= {})[p] = keep;
        s.sims.control.t = Date.now();
      });
      if (opened) toast(text(p, opened));
      window.dispatchEvent(new CustomEvent("basewatch", { detail: { programme: p } }));
    }
  }, 5000);
}
