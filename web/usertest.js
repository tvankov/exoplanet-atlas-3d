// A short user test inside the page, behind the "Test" button or ?test=1: four tasks watched by the page itself, three open questions. Nothing of it is
// loaded for a normal visitor. Every finished step is one row in the table "usertest" (supabase/usertest.sql): a random number for the run, the
// step, done / gave up / answer, the seconds, the typed answer, the size of the window and the language. No name, no account, no IP address
// in the table. The browser may only add rows, never read them.
import { SUPABASE_URL, SUPABASE_KEY } from "./auth.js";

const TEXT = {
  de: {
    title: "Kurzer Test der Seite",
    intro: "Vier kleine Aufgaben und drei Fragen, etwa 3 Minuten. Getestet wird die Seite, nicht du. Probiere einfach, ohne jemanden zu fragen.",
    privacy: "Gespeichert werden anonym: die Aufgaben, deine Zeiten, deine Antworten, die Fenstergröße und die Sprache. Bitte schreibe keine Namen oder Kontaktdaten in die Felder.",
    start: "Einverstanden, los",
    no: "Nein danke",
    of: (n, all) => `${n} von ${all}`,
    stuck: "Ich komme nicht weiter",
    found: "Gefunden",
    next: "Weiter",
    placeholder: "Deine Antwort",
    done: "Geschafft ✓",
    look: "Schau dich kurz um. Was kann man hier machen?",
    mars: "Schau dir den Mars an.",
    home: "Geh zurück zur Übersicht.",
    sky: "Finde heraus, wann es die nächsten Sternschnuppen gibt.",
    lang: "Stell die Sprache auf Englisch.",
    button: (phone) => `Was erwartest du hinter ${phone ? "dem runden Knopf ✦ oben rechts" : "„Mein Universum“ oben rechts"}?`,
    last: "Was war unklar oder hat dich gestört?",
    send: "Absenden",
    thanks: "Danke! Du kannst die Seite jetzt ganz normal weiter ansehen.",
    failed: "Danke! Leider konnte nicht alles gespeichert werden. Bitte schick einen Screenshot dieser Liste an die Person, die dir den Link gegeben hat.",
    close: "Schließen",
  },
  en: {
    title: "A short test of this page",
    intro: "Four small tasks and three questions, about 3 minutes. The page is tested, not you. Just try, without asking anyone.",
    privacy: "Stored anonymously: the tasks, your times, your answers, the window size and the language. Please do not type names or contact details.",
    start: "I agree, start",
    no: "No, thanks",
    of: (n, all) => `${n} of ${all}`,
    stuck: "I am stuck",
    found: "Found it",
    next: "Next",
    placeholder: "Your answer",
    done: "Done ✓",
    look: "Have a short look around. What can you do here?",
    mars: "Have a look at Mars.",
    home: "Go back to the overview.",
    sky: "Find out when the next shooting stars are.",
    lang: "Switch the language to German.",
    button: (phone) => `What do you expect behind ${phone ? "the round ✦ button at the top right" : "“My Universe” at the top right"}?`,
    last: "What was unclear or bothered you?",
    send: "Send",
    thanks: "Thank you! You can now go on exploring.",
    failed: "Thank you! Not everything could be stored. Please send a screenshot of this list to the person who gave you the link.",
    close: "Close",
  },
};

export function initUserTest(page) {
  const startLang = page.lang();
  const language = startLang === "de" ? "de" : "en";
  const tx = TEXT[language];
  const phone = window.matchMedia("(max-width: 640px)").matches;
  const run = crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
  const device = `${window.innerWidth}x${window.innerHeight} ${navigator.maxTouchPoints > 0 ? "touch" : "mouse"}`;
  const sent = []; // { row, ok }

  function save(step, result, seconds = null, answer = null) {
    const row = { run, step, result, seconds, answer: answer?.slice(0, 1000) || null, device, lang: startLang };
    const ok = fetch(`${SUPABASE_URL}/rest/v1/usertest`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
      keepalive: true,
    }).then((r) => r.ok, () => false);
    sent.push({ row, ok });
  }

  const el = (tag, cls, content) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content != null) e.textContent = content;
    return e;
  };
  const button = (label, run, cls) => {
    const b = el("button", cls, label);
    b.type = "button";
    b.addEventListener("click", run);
    return b;
  };
  const style = el("link");
  style.rel = "stylesheet";
  style.href = "usertest.css";
  document.head.append(style);
  const box = el("section", "ut");
  box.setAttribute("aria-live", "polite");
  // typing in the box must not move the map
  for (const type of ["keydown", "keyup"]) box.addEventListener(type, (e) => e.stopPropagation());
  document.body.append(box);
  const card = (cls, ...nodes) => {
    box.className = `ut ${cls}`;
    box.replaceChildren(...nodes);
    box.hidden = false;
  };

  // the tasks; setup: a known place to start from; check: the page sees that the task is done
  const steps = [
    { id: "look", ask: () => tx.look },
    { id: "mars", ask: () => tx.mars, setup: () => page.overview(), check: () => page.atPlanet("Mars") },
    { id: "home", ask: () => tx.home, setup: () => !page.atPlanet("Mars") && page.showMars(), check: () => page.atOverview() },
    { id: "sky", ask: () => tx.sky, check: () => !document.getElementById("sky-panel").hidden, self: true },
    { id: "lang", ask: () => tx.lang, check: () => page.lang() === (language === "de" ? "en" : "de"), after: () => page.setLang(startLang) },
    { id: "button", ask: () => tx.button(phone) },
    { id: "last", ask: () => tx.last },
  ];
  const tasks = steps.filter((s) => s.check);

  function show(i) {
    const step = steps[i];
    if (!step) return finish();
    const since = Date.now();
    const seconds = () => Math.round((Date.now() - since) / 1000);
    const goOn = () => {
      step.after?.();
      show(i + 1);
    };
    if (!step.check) {
      const field = el("textarea");
      field.placeholder = tx.placeholder;
      field.maxLength = 1000;
      field.rows = 3;
      card(
        "ask",
        el("p", "ut-task", step.ask()),
        field,
        button(step.id === "last" ? tx.send : tx.next, () => {
          save(step.id, "answer", seconds(), field.value.trim());
          goOn();
        }, "ut-main")
      );
      return;
    }
    page.closeWindows();
    step.setup?.();
    let timer = 0;
    const end = (result) => {
      clearInterval(timer);
      save(step.id, result, seconds());
      if (result === "gave_up") return goOn();
      card("bar", el("p", "ut-task", tx.done));
      setTimeout(goOn, 1800);
    };
    const row = el("div", "ut-row");
    row.append(el("small", "", tx.of(tasks.indexOf(step) + 1, tasks.length)));
    if (step.self) row.append(button(tx.found, () => end("done"), "ut-main"));
    row.append(button(tx.stuck, () => end("gave_up")));
    card("bar", el("p", "ut-task", step.ask()), row);
    // a moment for the setup to arrive, then watch; only a change from "not done" to "done" counts
    let open = false;
    timer = setInterval(() => {
      const now = step.check();
      if (!now) open = true;
      else if (open) end("done");
    }, 400);
  }

  async function finish() {
    page.finished();
    const results = await Promise.all(sent.map((s) => s.ok));
    const failed = results.includes(false);
    const nodes = [el("p", "ut-task", failed ? tx.failed : tx.thanks)];
    if (failed) nodes.push(el("pre", "", sent.map(({ row }) => [row.step, row.result, row.seconds, row.answer ?? ""].join(" | ")).join("\n")));
    nodes.push(button(tx.close, () => (box.hidden = true), "ut-main"));
    card("ask", ...nodes);
  }

  card(
    "ask",
    el("h2", "", tx.title),
    el("p", "", tx.intro),
    el("p", "ut-small", tx.privacy),
    button(tx.start, () => {
      save("start", "start");
      show(0);
    }, "ut-main"),
    button(tx.no, () => (box.hidden = true))
  );
}
