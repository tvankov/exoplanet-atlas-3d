// A "Read aloud" button for any text of the page (the discoveries, the discovery of the day, the sky events). It reads only with a voice
// that runs on the device: an online voice (some of Chrome's) would send the text to a server. Without such a voice the button stays
// hidden; some browsers load their voices late, then it appears once they are there. One reading at a time on the whole page: a new one
// stops the one before. The button changes its own label, so the panel around it does not need to be drawn again.

import { track } from "./stats.js";

const SPEAK_TEXT = {
  en: { speak: "Read aloud", stop: "Stop", title: "Read with a voice on your device; nothing is sent." },
  de: { speak: "Vorlesen", stop: "Stopp", title: "Mit einer Stimme auf deinem Gerät vorlesen; es wird nichts gesendet." },
  ja: { speak: "読み上げ", stop: "停止", title: "端末内の音声で読み上げます。何も送信されません。" },
  bg: { speak: "Прочети на глас", stop: "Спри", title: "Чете се с глас на устройството ти; нищо не се изпраща." },
};

let reading = null; // the button whose text is being read
let spoken = []; // the sentences of readAloud are held here: some browsers forget one that nothing points at, and its end never comes
let token = 0; // a stopped reading must not report its end

const localVoice = (lang) => window.speechSynthesis?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(lang)) ?? null;

function label(b, on) {
  const tx = SPEAK_TEXT[b.dataset.lang] ?? SPEAK_TEXT.en;
  b.textContent = on ? `■ ${tx.stop}` : `▶ ${tx.speak}`;
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", String(on));
}

// The start/stop buttons of the guides show whether something is being read, however it began.
function mirror() {
  for (const b of globalThis.document?.querySelectorAll(".speak-toggle") ?? []) label(b, !!reading);
}
export function readToggle(lang, texts) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "speak-button speak-toggle";
  b.dataset.lang = lang;
  b.title = (SPEAK_TEXT[lang] ?? SPEAK_TEXT.en).title;
  label(b, !!reading);
  const synth = window.speechSynthesis;
  b.hidden = !localVoice(lang);
  if (b.hidden && synth) synth.addEventListener("voiceschanged", () => (b.hidden = !localVoice(lang)), { once: true });
  b.addEventListener("click", () => (reading ? stopReading() : readAloud(lang, texts(), null, true)));
  return b;
}

export function stopReading() {
  token += 1;
  if (!reading) return;
  window.speechSynthesis?.cancel();
  label(reading, false);
  reading = null;
  mirror();
}

// The reading on its own, after a flight to a discovery: a switch at the top of the page (off until the visitor turns it on, kept in this
// browser only) and readAloud(), which calls onEnd() when the last paragraph was read to the end, not when it was stopped. Like the buttons
// it uses only a voice on the device.
const AUTO_KEY = "disc-voice";
let auto = false; // (off at first: a workshop that starts to speak by itself surprised new visitors)
try {
  auto = localStorage.getItem(AUTO_KEY) === "on";
} catch {
  // storage blocked
}
export const autoVoice = () => auto;
export function setAutoVoice(on) {
  auto = on;
  if (!on) stopReading();
  try {
    localStorage.setItem(AUTO_KEY, on ? "on" : "off");
  } catch {
    // not remembered
  }
}
// the browser loads its list of voices only when asked, and takes a moment: ask at once
globalThis.speechSynthesis?.getVoices();
export const isReading = () => !!reading;
// Every sentence of the page is spoken through here. On an iPhone the voice of the browser is silent with the ring switch on "silent"
// unless the page says that it plays sound on purpose (audioSession, Safari 16.4 and later), and Safari may leave the voice paused.
export function say(utterance) {
  try {
    if (globalThis.navigator?.audioSession) navigator.audioSession.type = "playback";
  } catch {
    // an older browser
  }
  window.speechSynthesis.resume?.();
  window.speechSynthesis.speak(utterance);
  if (utterance.volume !== 0) silentSwitchHint(utterance.lang);
}
// With the ring switch of an iPhone on "silent" the voice reports that it speaks and nothing is heard; a page cannot read the switch.
// So at the first reading of a visit a short note says it. A tap takes it away.
const HINT = {
  en: "Hearing nothing? Switch off silent mode on your iPhone.",
  de: "Nichts zu hören? Schalte den Stummschalter am iPhone aus.",
  ja: "音が聞こえませんか？iPhoneの消音モードを解除してください。",
  bg: "Не чуваш нищо? Изключи тихия режим на iPhone.",
};
let hinted = false;
function silentSwitchHint(lang) {
  if (hinted || !/iPhone/.test(globalThis.navigator?.userAgent ?? "")) return;
  hinted = true;
  const note = document.createElement("button");
  note.type = "button";
  note.id = "silent-hint";
  note.setAttribute("role", "status");
  note.textContent = `🔇 ${HINT[(lang ?? "en").slice(0, 2)] ?? HINT.en}`;
  note.addEventListener("click", () => note.remove());
  document.body.append(note);
  setTimeout(() => note.remove(), 8000);
}
// A phone lets a page speak only after it spoke once on a tap. The story starts later by itself (after the flight), so the first tap
// anywhere says nothing, silently, and opens the way.
let opened = false;
const open = () => {
  if (opened || !window.speechSynthesis) return;
  opened = true;
  const nothing = new SpeechSynthesisUtterance("."); // not empty: Safari does not count an empty one
  nothing.volume = 0;
  say(nothing);
};
// touchend too: Safari sends no click to the page for a tap on the picture
for (const type of ["click", "touchend"]) globalThis.document?.addEventListener(type, open, { capture: true });
// how long somebody takes to read it, for a story that goes on without a voice
export const readingTime = (texts) => Math.max(8000, texts.join(" ").length * 65);
export const hasVoice = (lang) => !!localVoice(lang);
// asked: the visitor pressed a button for it, so it reads also with the automatic reading switched off
export function readAloud(lang, texts, onEnd, asked = false, onParagraph = null) {
  stopReading();
  const voice = localVoice(lang);
  const list = texts.filter(Boolean);
  if ((auto || asked) && !voice && list.length && window.speechSynthesis && !window.speechSynthesis.getVoices().length) {
    const waiting = token; // the voices are not there yet: read as soon as they are
    window.speechSynthesis.addEventListener("voiceschanged", () => waiting === token && readAloud(lang, texts, onEnd, asked), { once: true });
    return true;
  }
  if ((!auto && !asked) || !voice || !list.length) return false;
  reading = document.createElement("button"); // not on the page: it only marks that something is being read
  reading.dataset.lang = lang;
  const mine = token;
  spoken = [];
  let started = false, ended = false;
  const finish = () => {
    if (mine !== token || ended) return;
    ended = true;
    reading = null;
    mirror();
    onEnd?.();
  };
  const sayAll = () =>
    list.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      spoken.push(u);
      u.voice = voice;
      u.lang = voice.lang;
      u.onstart = () => {
        started = true;
        onParagraph?.(i); // which paragraph begins now (the drawings of the tour follow it)
      };
      if (i === list.length - 1) u.onend = finish;
      say(u);
    });
  sayAll();
  mirror();
  // Some browsers drop a sentence without a word (after a cancel, say): not started after two seconds, then it is asked for once more.
  setTimeout(() => {
    if (started || ended || mine !== token) return;
    for (const u of spoken) u.onstart = u.onend = null;
    spoken = [];
    window.speechSynthesis.cancel();
    setTimeout(() => !ended && mine === token && sayAll(), 150);
  }, 2000);
  // a phone may stay silent without saying so: then the story goes on at reading pace
  setTimeout(() => !started && !ended && mine === token && setTimeout(() => !started && finish(), readingTime(list)), 6000);
  return true;
}

// lang: the language of the page; texts: the paragraphs, or a function that gives them when the button is pressed; id: a short name for the
// statistics (only the name is counted, see stats.js).
export function speakButton(lang, texts, id) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "speak-button";
  b.dataset.lang = lang;
  b.title = (SPEAK_TEXT[lang] ?? SPEAK_TEXT.en).title;
  label(b, false);
  const synth = window.speechSynthesis;
  b.hidden = !localVoice(lang);
  if (b.hidden && synth) synth.addEventListener("voiceschanged", () => (b.hidden = !localVoice(lang)), { once: true });
  b.addEventListener("click", () => {
    if (reading === b) return stopReading();
    stopReading();
    const voice = localVoice(lang);
    const list = (typeof texts === "function" ? texts() : texts).filter(Boolean);
    if (!voice || !list.length) return;
    reading = b;
    label(b, true);
    const mine = token;
    // one utterance per paragraph: some browsers cut long texts off
    list.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      if (i === list.length - 1)
        u.onend = u.onerror = () => {
          if (mine !== token) return;
          label(b, false);
          reading = null;
        };
      say(u);
    });
    track(`speak-${id}`);
  });
  return b;
}
