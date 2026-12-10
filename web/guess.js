// A small game of guessing with a slider, for the learning steps: first the guess, then the real number, so that it is remembered better.
// Each item has a question, the range of the slider (log: a scale that doubles its steps, for numbers that differ a lot), the real value and
// how close counts as "nearly exact" (tight) and "close" (near), as the share the guess is off. Nothing is stored or sent anywhere. The pure
// parts (value of the slider, verdict) are tested in tests/guess.test.mjs.

// the slider (0 to 1000) to a value, and back
export function valueOf(g, slider) {
  const p = slider / 1000;
  const v = g.log ? g.min * Math.pow(g.max / g.min, p) : g.min + (g.max - g.min) * p;
  const step = g.step ?? 1;
  return Number((Math.round(v / step) * step).toFixed(4));
}
export function sliderOf(g, value) {
  const p = g.log ? Math.log(value / g.min) / Math.log(g.max / g.min) : (value - g.min) / (g.max - g.min);
  return Math.round(Math.min(1, Math.max(0, p)) * 1000);
}
// how far off a guess is, as a share of the real value
export const offBy = (g, guess) => Math.abs(guess - g.real) / g.real;
export function verdict(g, guess) {
  const off = offBy(g, guess);
  return off <= g.tight ? "tight" : off <= g.near ? "near" : "far";
}

// the game as an element. items: [{ id, question, min, max, log, step, real, tight, near, show(v), realText }]; text: { title, ask, next, again,
// verdict: { tight, near, far }, score(n, total) }
export function guessGame({ items, text }) {
  const el = (tag, cls, content) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content != null) e.textContent = content;
    return e;
  };
  const root = el("div", "sun-guess");
  root.append(el("h4", "", text.title));
  const stage = el("div", "sun-stage");
  root.append(stage);
  let index = 0;
  const hits = [];
  const show = () => {
    stage.replaceChildren();
    if (index >= items.length) {
      const near = hits.filter((h) => h !== "far").length;
      stage.append(el("p", "sun-score", text.score(near, items.length)));
      const again = el("button", "uni-link", text.again);
      again.type = "button";
      again.addEventListener("click", () => ((index = 0), (hits.length = 0), show()));
      stage.append(again);
      return;
    }
    const g = items[index];
    stage.append(el("p", "sun-q", `${index + 1}/${items.length} · ${g.question}`));
    const slider = el("input", "sun-slider");
    slider.type = "range";
    slider.min = "0";
    slider.max = "1000";
    slider.value = String(sliderOf(g, g.start ?? g.min));
    slider.setAttribute("aria-label", g.question);
    const value = el("strong", "sun-value", g.show(valueOf(g, Number(slider.value))));
    slider.addEventListener("input", () => (value.textContent = g.show(valueOf(g, Number(slider.value)))));
    const ask = el("button", "uni-primary", text.ask);
    ask.type = "button";
    ask.addEventListener("click", () => {
      const guess = valueOf(g, Number(slider.value));
      const v = verdict(g, guess);
      hits.push(v);
      slider.disabled = true;
      ask.remove();
      const answer = el("div", `sun-answer ${v}`);
      answer.setAttribute("role", "status");
      answer.append(el("strong", "", text.verdict[v]), ` ${g.show(guess)} · ${g.realText}`);
      const next = el("button", "uni-primary", text.next);
      next.type = "button";
      next.addEventListener("click", () => (index++, show()));
      stage.append(answer, next);
    });
    stage.append(slider, value, ask);
  };
  show();
  return root;
}
