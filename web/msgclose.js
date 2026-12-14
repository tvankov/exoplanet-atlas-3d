// A × at the top right of the messages that lie over the 3D picture of the workshops. The workshops write the message with textContent
// (which throws the button out again), so an observer puts it back. A closed message stays closed while only its numbers change (the
// running test), and comes back with another message or after the workshop has hidden it itself. The × is drawn by CSS, so that
// the text of the message stays the words alone.

const LABEL = { en: "Close", de: "Schließen", ja: "閉じる", bg: "Затвори" };

export function closableMessage(message, lang) {
  const x = document.createElement("button");
  x.type = "button";
  x.className = "island-msg-x";
  x.setAttribute("aria-label", LABEL[lang] ?? LABEL.en);
  const key = () => message.textContent.replace(/[\d.,]+/g, "").slice(0, 16); // the kind of message, without its numbers
  let closed = null;
  const show = () => message.classList.toggle("closed", closed !== null);
  x.addEventListener("click", () => {
    closed = key();
    show();
  });
  new MutationObserver((records) => {
    if (x.parentNode !== message) message.append(x);
    const hiddenByWorkshop = message.hidden && records.some((r) => r.type === "attributes");
    if (closed !== null && (hiddenByWorkshop || (message.textContent && key() !== closed))) closed = null;
    if ((closed !== null) !== message.classList.contains("closed")) show();
  }).observe(message, { childList: true, attributes: true, attributeFilter: ["hidden", "class"] });
  message.append(x);
}
