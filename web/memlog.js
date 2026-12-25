// A small log for the scenes that fill a phone's memory (the page of an iPhone is closed and reloaded by the system when a scene takes too much,
// and no message is left). While a scene is open its numbers are written every second to the storage of the page; when the page comes back and
// the scene was never closed, a note shows the last lines, to be photographed. ?log shows the log of the last visit at any time.
const KEY = "memlog";
const OPEN = "memlog-open";
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};
const write = (rows) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows.slice(-60)));
  } catch {
    /* storage full or off: the log is a help, not a need */
  }
};
const stamp = () => new Date().toLocaleTimeString("de-DE");
export function memLog(msg, renderer = null, extra = null) {
  const info = renderer?.info;
  const n = info ? `geo ${info.memory.geometries} tex ${info.memory.textures} prog ${info.programs?.length ?? 0} tri ${info.render.triangles}` : "";
  const heap = performance.memory ? ` heap ${Math.round(performance.memory.usedJSHeapSize / 1048576)}MB` : "";
  const cv = ` canvases ${document.querySelectorAll("canvas").length}`;
  let more = "";
  try {
    more = extra ? ` ${extra()}` : "";
  } catch {
    /* the extra numbers are a help only */
  }
  write([...read(), `${stamp()} ${msg} ${n}${heap}${cv}${more}`.trim()]);
}
// while a scene is open: a line every second, and the marker "open" (removed at a clean close)
export function memWatch(name, renderer, extra = null) {
  try {
    localStorage.setItem(OPEN, name);
  } catch {
    /* see above */
  }
  memLog(`open ${name}`, renderer, extra);
  const t = setInterval(() => memLog(`.. ${name}`, renderer, extra), 1000);
  return () => {
    clearInterval(t);
    memLog(`closed ${name}`, renderer, extra);
    try {
      localStorage.removeItem(OPEN);
    } catch {
      /* see above */
    }
  };
}
// at the start of the page: a scene still open at the last visit can mean that the system closed the page, but a plain reload looks the
// same, so the log is shown only when it is asked for with ?log, never to a visitor
export function memReport() {
  const forced = /[?&]log(&|$)/.test(location.search);
  let was = null;
  try {
    was = localStorage.getItem(OPEN);
    localStorage.removeItem(OPEN);
  } catch {
    /* see above */
  }
  if (!forced) return;
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;max-height:55vh;overflow:auto;padding:10px 12px;border-radius:12px;background:rgba(10,16,30,.95);color:#dfe9ff;font:11px/1.4 ui-monospace,Menlo,monospace;border:1px solid #ff8a6e;white-space:pre-wrap";
  const rows = read().slice(-14);
  box.textContent = `${was ? `Die Seite wurde in der Szene "${was}" vom System beendet (Speicher).` : "Log"}\n${rows.join("\n")}`;
  const x = document.createElement("button");
  x.textContent = "OK";
  x.style.cssText = "display:block;margin:8px 0 0 auto;padding:4px 14px;border-radius:8px;border:0;background:#4aa8ff;color:#00122e;font:600 12px system-ui";
  x.addEventListener("click", () => box.remove());
  box.append(x);
  document.body.append(box);
}
