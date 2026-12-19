// A box to type the exact value beside every slider of the page (all the simulations, the games and the tools use one). The slider stays as it is:
// the box shows its value, a typed value is set on the slider (as the slider itself would: "input" and "change" events, within its min, max and step),
// and when the slider moves by itself the box follows. A slider can opt out with data-nobox.
const SELECTOR = 'input[type="range"]:not([data-nobox])';

const decimals = (step) => {
  const s = String(step);
  return s.includes(".") ? s.split(".")[1].length : 0;
};

// Some sliders do not carry the value itself: a log slider (data-sb-lo, data-sb-hi: 0..1000 runs from lo to hi on a log scale) or one with a
// factor (data-sb-scale). For those the box shows and takes the real value.
const kindOf = (slider) => {
  const d = slider.dataset;
  if (d.sbLo && d.sbHi) {
    const lo = +d.sbLo;
    const hi = +d.sbHi;
    const top = +(slider.max || 1000);
    return {
      min: lo,
      max: hi,
      step: "any",
      show: (v) => {
        const x = lo * (hi / lo) ** (v / top);
        return String(+(x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)));
      },
      read: (x) => Math.round((Math.log(Math.min(hi, Math.max(lo, x)) / lo) / Math.log(hi / lo)) * top),
    };
  }
  if (d.sbScale) {
    const k = +d.sbScale;
    return { min: +(slider.min || 0) * k, max: +(slider.max || 100) * k, step: String(k), show: (v) => String(+(v * k).toFixed(6)), read: (x) => Math.round(x / k) };
  }
  const step = slider.step && slider.step !== "any" ? +slider.step : 1;
  const min = slider.min === "" ? 0 : +slider.min;
  const max = slider.max === "" ? 100 : +slider.max;
  return {
    min,
    max,
    step: String(step),
    show: (v) => String(+(+v).toFixed(decimals(step))),
    read: (x) => Math.min(max, Math.max(min, Math.round((x - min) / step) * step + min)),
  };
};

function attach(slider) {
  if (slider.dataset.sbDone) return;
  slider.dataset.sbDone = "1";
  const box = document.createElement("input");
  box.type = "number";
  box.className = "sb-box";
  box.setAttribute("aria-label", slider.getAttribute("aria-label") || "Value");
  const sync = () => {
    if (document.activeElement === box) return;
    const k = kindOf(slider);
    box.min = String(k.min);
    box.max = String(k.max);
    box.step = k.step;
    box.value = k.show(slider.value);
  };
  const apply = () => {
    const x = parseFloat(box.value);
    if (!Number.isFinite(x)) return;
    slider.value = String(kindOf(slider).read(x));
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    slider.dispatchEvent(new Event("change", { bubbles: true }));
  };
  box.addEventListener("change", () => {
    apply();
    box.blur();
    sync();
  });
  box.addEventListener("keydown", (ev) => {
    ev.stopPropagation(); // (the keys of the page: W A S D, arrows and the like) must not act while typing
    if (ev.key === "Enter") box.blur();
  });
  box.addEventListener("keyup", (ev) => ev.stopPropagation());
  slider.addEventListener("input", sync);
  slider.addEventListener("change", sync);
  slider.after(box);
  sync();
  slider._sbSync = sync;
}

function scan(root) {
  if (root.matches?.(SELECTOR)) attach(root);
  root.querySelectorAll?.(SELECTOR).forEach(attach);
}

scan(document);
new MutationObserver((list) => {
  for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n);
}).observe(document.documentElement, { childList: true, subtree: true });
// a slider that is set by the program (no event): the boxes follow it
setInterval(() => {
  for (const s of document.querySelectorAll('input[type="range"][data-sb-done]')) s._sbSync?.();
}, 500);
