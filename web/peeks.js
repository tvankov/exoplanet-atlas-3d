// Two buttons in the chapter "Verstehen" that show something in the 3D view, with a line of text under them.
// items: [{ icon, label, note() -> text, start() -> false when it cannot be shown now, stop() }]. Only one is on at a time.
// Returns { nodes, off(), tell() }: nodes go into the panel, off() ends the view that is on, tell() writes its text anew.
export function peeks(items) {
  const row = document.createElement("div");
  row.className = "mb-tools";
  const note = document.createElement("p");
  note.className = "hint mb-note";
  note.hidden = true;
  let now = null;
  const buttons = items.map((item) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mb-tool";
    b.dataset.icon = item.icon;
    b.textContent = item.label;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      const again = now === item;
      off();
      if (again || item.start() === false) return;
      now = item;
      b.setAttribute("aria-pressed", "true");
      tell();
    });
    return b;
  });
  const tell = () => {
    if (!now) return;
    const text = now.note();
    if (note.textContent !== text) note.textContent = text;
    note.hidden = false;
  };
  function off() {
    if (!now) return;
    const was = now;
    now = null;
    note.hidden = true;
    for (const b of buttons) b.setAttribute("aria-pressed", "false");
    was.stop();
  }
  row.append(...buttons);
  return { nodes: [row, note], off, tell, get on() { return now; } };
}
