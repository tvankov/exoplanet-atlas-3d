// DRAFT, only with ?leiste in the address: a bar at the bottom with five labelled buttons (Start, Discover, Learn, Simulations, You) that stands in for the tabs of My Universe. Discover opens
// the swipe view (navfeed.js); its "All" shows every experience as a small picture, sorted by chapter, and a tap goes to it in the swipe view.
import { initNavFeed, seenSet } from "./navfeed.js";
import { initNavSims } from "./navsims.js";
import { GRAVITY, BODY_KEY } from "./youworlds.js";
import { PATHS, PARTS, LEARN_TEXT } from "./learn.js";
// a picture for every learning path (stills of the swipe view)
const PATH_PIC = { solar: "intro-sun", alpha: "proxima-cen-b", exo: "trappist-1", hab: "pale-blue-dot", zod: "omega-centauri-night", names: "betelgeuse-dimming", stars: "intro-stars", birth: "pds-70-b", life: "sun-red-giant", compact: "m87-black-hole", nebula: "pillars-of-creation", milky: "fermi-bubbles", local: "andromeda-collision", galaxies: "cartwheel-galaxy", clusters: "bullet-cluster", observable: "oldest-light", bigbang: "intro-bang" };

const TEXT = {
  en: { testRow: "☑ Test this page", stepsN: (n) => `${n} steps`, learnTestGo: "Start the test", testQ: (n) => `${n} questions`, learnTestLocked: (n) => `Final test · opens after ${n} steps`, learnNext: "Go on learning", learnFirst: "Your first path", learnGo: "Go on", learnBegin: "Start", stepOf: (n, m) => `Step ${n} of ${m}`, mins: (n) => `about ${n} min`, learnPath: "Your path", learnDoneN: (n) => `${n} ${n === 1 ? "step" : "steps"} done so far`, learnTest: "Final test", learnAll: "All learning paths", learnPassed: "Passed", youKicker: "You on Mars", youLine: (moon) => `That is what a scale shows on Mars. On the Moon it would be ${moon} kg.`, youAsk: "How much do you weigh there?", youAskLine: "Enter your weight and the page works it out for every world. It stays in this browser.", youGo: "All worlds", youAskGo: "Work it out", start: "Start", next: "Next", of: "of", discover: "Discover", learn: "Learn", sims: "Missions", self: "You", title: "All experiences", close: "Close" },
  de: { testRow: "☑ Die Seite testen", stepsN: (n) => `${n} Schritte`, learnTestGo: "Test starten", testQ: (n) => `${n} Fragen`, learnTestLocked: (n) => `Abschlusstest · frei nach ${n} Schritten`, learnNext: "Weiter lernen", learnFirst: "Dein erster Lernpfad", learnGo: "Weiter", learnBegin: "Los geht's", stepOf: (n, m) => `Schritt ${n} von ${m}`, mins: (n) => `etwa ${n} Min.`, learnPath: "Dein Pfad", learnDoneN: (n) => `${n} ${n === 1 ? "Schritt" : "Schritte"} geschafft`, learnTest: "Abschlusstest", learnAll: "Alle Lernpfade", learnPassed: "Bestanden", youKicker: "Du auf dem Mars", youLine: (moon) => `So viel zeigt eine Waage auf dem Mars. Auf dem Mond wären es ${moon} kg.`, youAsk: "Wie viel wiegst du dort?", youAskLine: "Gib dein Gewicht ein, die Seite rechnet es für jede Welt aus. Es bleibt in diesem Browser.", youGo: "Alle Welten ansehen", youAskGo: "Ausrechnen", start: "Start", next: "Weiter", of: "von", discover: "Entdecken", learn: "Lernen", sims: "Missionen", self: "Du", title: "Alle Erlebnisse", close: "Schließen" },
};
const ICON = {
  start: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/>',
  discover: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
  learn: '<path d="M3 5.5C5.6 4 8.6 4 12 6c3.4-2 6.4-2 9-.5V19c-2.6-1.5-5.6-1.5-9 .5-3.4-2-6.4-2-9-.5z"/><path d="M12 6v13.5"/>',
  sims: '<path d="M12 2.8c3 2 4.6 5.6 4.4 9.7L14.6 16H9.4l-1.8-3.5C7.4 8.4 9 4.8 12 2.8z"/><circle cx="12" cy="9.6" r="1.7"/><path d="M9.4 16 7.8 20.2l2.8-1.6M14.6 16l1.6 4.2-2.8-1.6"/>',
  self: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-4 4-6.2 7.5-6.2s6.3 2.2 7.5 6.2"/>',
};

const CSS = `
/* One style for the whole page: the one of the journey (draftb.css) — white on black, one light pill for the main action, thin lines,
   the name in spaced capitals. The cards of the dock and the round button of My Universe are what the bar does now. */
#dock, #hint-line, #account-button { display: none !important; }
#logo { line-height: 36px !important; font-size: 0.95rem !important; font-weight: 600 !important; letter-spacing: 0.22em !important; text-transform: uppercase; color: rgba(225, 236, 250, 0.85) !important; text-shadow: none !important; }
#logo::after { color: rgba(225, 236, 250, 0.6) !important; }
#search-button, #voice-button, #test-button { position: fixed !important; top: 12px !important; z-index: 6; height: 40px !important; border: 1px solid rgba(220, 232, 250, 0.22) !important; background: rgba(6, 12, 26, 0.55) !important; color: #e6f0ff !important; -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: none !important; }
#search-button, #voice-button { width: 40px !important; padding: 0 !important; border-radius: 50% !important; font-size: 0 !important; }
#search-button::before, #voice-button::before { content: ""; display: block; width: 20px; height: 20px; margin: auto; background: #e6f0ff; -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round'%3E%3Ccircle cx='10.5' cy='10.5' r='6'/%3E%3Cpath d='m15 15 5 5'/%3E%3C/svg%3E") center / contain no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round'%3E%3Ccircle cx='10.5' cy='10.5' r='6'/%3E%3Cpath d='m15 15 5 5'/%3E%3C/svg%3E") center / contain no-repeat; }
#voice-button::before { -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 9.5h3.5L12 5.5v13l-4.5-4H4z'/%3E%3Cpath d='M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'/%3E%3C/svg%3E"); mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 9.5h3.5L12 5.5v13l-4.5-4H4z'/%3E%3Cpath d='M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'/%3E%3C/svg%3E"); }
#voice-button[aria-pressed="false"]::before { -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 9.5h3.5L12 5.5v13l-4.5-4H4z'/%3E%3Cpath d='m16 9.5 5 5M21 9.5l-5 5'/%3E%3C/svg%3E"); mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 9.5h3.5L12 5.5v13l-4.5-4H4z'/%3E%3Cpath d='m16 9.5 5 5M21 9.5l-5 5'/%3E%3C/svg%3E"); opacity: 0.7; }
#search-button { right: 12px !important; }
#voice-button { right: 60px !important; }
#test-button { right: 108px !important; min-width: 0 !important; padding: 0 14px !important; border-radius: 999px !important; color: #c9d8ee !important; font-weight: 500 !important; }
body:has(.hero:not(.hero-leaving)):not(:has(.bb-film, .st-scene)) #test-button:not([hidden]) { top: 14px !important; right: 16px !important; }
#nav-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 13; display: grid; grid-template-columns: repeat(5, 1fr); padding: 4px 6px calc(6px + env(safe-area-inset-bottom)); background: rgba(4, 8, 18, 0.88); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); border-top: 1px solid rgba(220, 232, 250, 0.12); }
#nav-bar button { display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; padding: 6px 0 5px; border: 0; background: none; color: rgba(196, 208, 226, 0.7); font: inherit; font-size: 0.74rem; font-weight: 500; cursor: pointer; -webkit-tap-highlight-color: transparent; }
#nav-bar button svg { box-sizing: content-box; width: 24px; height: 24px; padding: 4px 18px; border-radius: 999px; transition: background-color 0.2s, color 0.2s; }
#nav-bar button.on { color: #f4f7fb; font-weight: 700; }
#nav-bar button.on svg { color: #9cc8ff; background: rgba(156, 200, 255, 0.2); box-shadow: 0 0 18px rgba(156, 200, 255, 0.25); }
/* Start: the map, and one card over the bar with what comes next */
#nav-next { position: fixed; z-index: 7; left: 12px; right: 12px; bottom: calc(70px + env(safe-area-inset-bottom)); display: flex; align-items: center; gap: 12px; max-width: 520px; margin: 0 auto; padding: 8px 10px 8px 8px; border: 1px solid rgba(170, 200, 240, 0.2); border-radius: 16px; background: rgba(4, 8, 18, 0.88); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); color: #f4f7fb; font: inherit; text-align: left; cursor: pointer; }
#nav-next[hidden] { display: none; }
#nav-next img { flex: none; width: 56px; height: 76px; border-radius: 10px; object-fit: cover; background: #0b1220; }
#nav-next .t { flex: 1; min-width: 0; display: grid; gap: 3px; }
#nav-next small { font-size: 0.68rem; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; color: #9cc8ff; }
#nav-next strong { font-size: 1.1rem; font-weight: 650; letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#nav-next .t span { font-size: 0.85rem; line-height: 1.3; color: #c9d8ee; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
/* "Test" stands in the menu under "About the page" (see initNavDraft), not in the top bar */
body.nav-draft #test-button { display: none !important; }
#nav-next .go { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: #e6f0ff; color: #06101f; }
#nav-next .go svg { width: 15px; height: 15px; margin-left: 2px; }
@media (min-width: 641px) { #nav-next { bottom: 96px; } }
body:has(#story:not([hidden])) #nav-next, body:has(#trip-hud:not([hidden])) #nav-next, body:has(#pick-hint:not([hidden])) #nav-next,
body:has(#flight-caption:not([hidden])) #nav-next, body:has(#dpath:not([hidden])) #nav-next, body:has(#tour:not([hidden])) #nav-next,
body:has(#welcome:not([hidden])) #nav-next, body:has(.hero:not(.hero-leaving)) #nav-next, body:has(#profile-panel:not([hidden])) #nav-next { display: none; }
/* You: a page of its own over the whole screen (no sheet over the map), with one big moment at the top */
body.nav-page #profile-panel { top: 0 !important; left: 0 !important; right: 0 !important; bottom: calc(66px + env(safe-area-inset-bottom)) !important; width: auto !important; height: auto !important; max-height: none !important; transform: none !important; border: 0 !important; border-radius: 0 !important; background: #02040a !important; padding: calc(16px + env(safe-area-inset-top)) 16px 28px !important; }
body.nav-page #profile-panel > :not(#profile-close) { max-width: 620px; margin-left: auto; margin-right: auto; }
@media (min-width: 641px) { body.nav-page #profile-panel { bottom: 0 !important; padding-bottom: 110px !important; } }
body.nav-page #profile-title { font-size: clamp(2rem, 8.4vw, 2.6rem) !important; font-weight: 650; letter-spacing: -0.015em; margin-top: 4px; margin-bottom: 14px; }
#nav-you { display: none; }
body.nav-page #profile-close, body.nav-draft #menu-home { display: none !important; }
body.nav-page #profile-panel .sheet-toggle { display: none !important; }
body.nav-self #nav-you { display: block; position: relative; overflow: hidden; min-height: 320px; margin-bottom: 14px; border: 1px solid rgba(170, 200, 240, 0.2); border-radius: 16px; background: #070d1a; }
#nav-you img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
#nav-you::after { content: ""; position: absolute; inset: 0; background: linear-gradient(transparent 25%, rgba(2, 4, 10, 0.55) 55%, rgba(2, 4, 10, 0.95)); }
#nav-you .t { position: relative; z-index: 1; display: grid; gap: 8px; padding: 150px 18px 18px; }
#nav-you small { font-size: 0.78rem; font-weight: 600; letter-spacing: 0.22em; text-transform: uppercase; color: rgba(225, 236, 250, 0.85); }
#nav-you strong { font-size: clamp(2.3rem, 11vw, 3.2rem); font-weight: 650; line-height: 1.02; letter-spacing: -0.02em; color: #f4f7fb; text-wrap: balance; }
#nav-you p { margin: 0; font-size: 0.98rem; line-height: 1.45; color: #c9d8ee; }
#nav-you button { justify-self: start; min-height: 48px; margin-top: 6px; padding: 0 22px; border: 0; border-radius: 999px; background: #e6f0ff; color: #06101f; font: inherit; font-weight: 700; cursor: pointer; }
#nav-you button:hover { background: #fff; box-shadow: 0 0 30px rgba(150, 200, 255, 0.45); }
/* Learn: one big card with the next step, the path open now as a line of stations, then all paths in rows (instead of the grid of cards) */
#nav-learn { display: none; }
body.nav-learn-home #nav-learn { display: grid; gap: 12px; margin-bottom: 18px; }
body.nav-learn-home #universe-body .uni-progress, body.nav-learn-home #universe-body .uni-found, body.nav-learn-home #universe-body .uni-section:has(.learn-card) { display: none !important; }
#nav-learn .next { position: relative; overflow: hidden; display: block; min-height: 340px; padding: 0; border: 1px solid rgba(170, 200, 240, 0.2); border-radius: 16px; background: #070d1a; color: #f4f7fb; font: inherit; text-align: left; cursor: pointer; }
#nav-learn .next img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
#nav-learn .next::after { content: ""; position: absolute; inset: 0; background: linear-gradient(transparent 25%, rgba(2, 4, 10, 0.6) 55%, rgba(2, 4, 10, 0.95)); }
#nav-learn .next .t { position: relative; z-index: 1; display: grid; gap: 8px; padding: 170px 18px 18px; }
#nav-learn .next small { font-size: 0.78rem; font-weight: 600; letter-spacing: 0.22em; text-transform: uppercase; color: rgba(225, 236, 250, 0.85); }
#nav-learn .next strong { font-size: clamp(1.9rem, 8vw, 2.4rem); font-weight: 650; line-height: 1.06; letter-spacing: -0.015em; text-wrap: balance; }
#nav-learn .next .t > span:not(.pill) { color: #c9d8ee; font-size: 0.95rem; }
#nav-learn .next .pill { justify-self: start; display: inline-flex; align-items: center; min-height: 48px; margin-top: 6px; padding: 0 22px; border-radius: 999px; background: #e6f0ff; color: #06101f; font-weight: 700; }
#nav-learn .next:hover .pill { background: #fff; box-shadow: 0 0 30px rgba(150, 200, 255, 0.45); }
#nav-learn h3 { margin: 16px 0 0; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.22em; text-transform: uppercase; color: #9cc8ff; }
#nav-learn h4 { margin: 10px 0 0; font-size: 1rem; font-weight: 650; color: #e6f0ff; }
#nav-learn .sub { margin: 0; font-size: 0.92rem; line-height: 1.45; color: #c9d8ee; }
#nav-learn .line { position: relative; margin: 2px 0 0; padding: 0; list-style: none; }
#nav-learn .line::before { content: ""; position: absolute; left: 17px; top: 26px; bottom: 26px; width: 3px; background: rgba(220, 232, 250, 0.28); }
#nav-learn .line button { position: relative; display: flex; align-items: center; gap: 14px; width: 100%; min-height: 52px; padding: 6px 0; border: 0; background: none; color: #c4d0e2; font: inherit; text-align: left; cursor: pointer; }
#nav-learn .line i { flex: none; display: grid; place-items: center; width: 37px; height: 37px; border: 2px solid rgba(220, 232, 250, 0.28); border-radius: 50%; background: #02040a; font-style: normal; font-size: 0.9rem; font-weight: 700; color: #c4d0e2; }
#nav-learn .line .done i { border-color: #9cc8ff; background: #9cc8ff; color: #06101f; }
#nav-learn .line .done button { color: #e6f0ff; }
#nav-learn .line .now i { border-color: #e6f0ff; background: #e6f0ff; color: #06101f; box-shadow: 0 0 0 6px rgba(156, 200, 255, 0.18), 0 0 24px rgba(156, 200, 255, 0.5); }
#nav-learn .line .now button { color: #f4f7fb; font-weight: 700; }
#nav-learn .line .goal i { border-style: dashed; }
#nav-learn .row { display: flex; gap: 10px; margin: 0 -16px; padding: 2px 16px 4px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
#nav-learn .row::-webkit-scrollbar { display: none; }
#nav-learn .path { flex: none; display: grid; align-content: start; gap: 4px; width: 148px; padding: 0 0 10px; overflow: hidden; border: 1px solid rgba(170, 200, 240, 0.2); border-radius: 14px; background: #070d1a; color: #e6f0ff; font: inherit; text-align: left; scroll-snap-align: start; cursor: pointer; }
#nav-learn .path img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; background: #0b1220; }
#nav-learn .path strong { padding: 4px 10px 0; font-size: 0.92rem; font-weight: 650; line-height: 1.2; }
#nav-learn .path small { padding: 0 10px; font-size: 0.78rem; color: #c4d0e2; }
#nav-learn .path.passed small { color: #9cc8ff; }
/* the workshops on the island: the green of the step guide and of the first chapter is the blue of the journey (amber and violet stay, they tell the parts apart) */
body.nav-draft .area-guide { --area: 156, 200, 255; }
body.nav-draft button.ch-tab:not(.ch-2):not(.ch-3) { --ch: 156, 200, 255; }
body.nav-draft .island-guide { background: rgba(156, 200, 255, 0.08); border-color: rgba(156, 200, 255, 0.35); }
body.nav-draft .island-guide-dot.done { background: rgba(156, 200, 255, 0.55); }
body.nav-draft .island-guide-dot.on { background: #9cc8ff; border-color: #9cc8ff; }
body.nav-draft button.speak-button { border-color: rgba(156, 200, 255, 0.45); }
body.nav-draft button.speak-button:hover { background: rgba(156, 200, 255, 0.12); }
body.nav-draft button.speak-button.on { background: rgba(156, 200, 255, 0.2); border-color: rgba(156, 200, 255, 0.8); }
body.nav-draft .island-msg { background: rgba(8, 16, 32, 0.86); border-color: rgba(156, 200, 255, 0.6); color: #e6f0ff; }
body.nav-draft .island-hub-btn.on { background: rgba(156, 200, 255, 0.18); border-color: rgba(156, 200, 255, 0.7); }
/* the points of the pages stand in their column (on a computer too), where the X was */
body.nav-page #profile-panel .uni-xp { right: max(16px, calc(50% - 310px)); }
#nav-learn .line button:disabled { cursor: default; }
/* the head of a workshop: the title in at most two lines, the buttons whole beside it */
body.nav-draft .island-bar strong { min-width: 0; font-size: 14px; line-height: 1.2; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
body.nav-draft .island-bar button { flex: none; white-space: nowrap; }
/* on a phone the buttons stand whole; a workshop names itself big in its card just below, so its title leaves the head (no text twice) */
@media (max-width: 420px) { body.nav-draft .island-bar { gap: 6px; justify-content: flex-end; } body.nav-draft .island-bar button:not(.island-close) { padding: 6px 10px; font-size: 13px; } body.nav-draft .island:has(.island-guide) .island-bar strong { display: none; } }
/* You: the certificates in a row to swipe (seventeen of them one below the other were three screens long) */
body.nav-self #universe-body .uni-certs { display: flex; gap: 10px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; scrollbar-width: none; }
body.nav-self #universe-body .uni-certs::-webkit-scrollbar { display: none; }
body.nav-self #universe-body .uni-cert { flex: none; width: 176px; flex-direction: column; align-items: stretch; gap: 10px; scroll-snap-align: start; }
body.nav-self #universe-body .uni-cert-paper { width: 100%; height: auto; aspect-ratio: 92 / 96; }
/* the pill "Back to the journey" of the story (draftb.js) does what the card "Next" of Start does, and it would leave the draft */
body.nav-draft .b-back { display: none !important; }
/* My Universe stands above the bar, which now switches its areas */
#profile-panel #account-box { margin: 4px 0 14px; padding: 12px 14px; border: 1px solid rgba(170, 200, 240, 0.2); border-radius: 16px; background: rgba(230, 240, 255, 0.04); }
#profile-panel #account-box h3 { margin-top: 0; }
@media (max-width: 640px) { #profile-panel { bottom: calc(66px + env(safe-area-inset-bottom)) !important; height: min(72dvh, calc(100dvh - 150px)) !important; } }
@media (min-width: 641px) { #profile-panel { top: calc(50% - 38px) !important; height: min(860px, calc(100dvh - 160px)) !important; max-height: calc(100dvh - 160px) !important; } }
#nav-bar button:active { opacity: 0.7; }
#nav-bar button:focus-visible { outline: 2px solid #9cc8ff; outline-offset: -2px; }
@media (min-width: 641px) { #nav-bar { left: 50%; right: auto; width: 520px; bottom: 16px; transform: translateX(-50%); border: 1px solid rgba(170, 200, 240, 0.2); border-radius: 16px; padding-bottom: 4px; } }
body:has(#story:not([hidden])) #nav-bar, body:has(#trip-hud:not([hidden])) #nav-bar, body:has(#pick-hint:not([hidden])) #nav-bar,
body:has(#flight-caption:not([hidden])) #nav-bar, body:has(#dpath:not([hidden])) #nav-bar,
body:has(#tour:not([hidden])) #nav-bar, body:has(#welcome:not([hidden])) #nav-bar, body:has(.hero:not(.hero-leaving)) #nav-bar { display: none; }
#nav-sheet { position: fixed; inset: 0; z-index: 41; overflow-y: auto; overscroll-behavior: contain; background: #02040a; color: #e6f0ff; padding: 0 16px calc(96px + env(safe-area-inset-bottom)); font: inherit; }
/* in Discover the bar stays, over the feed and its grid: Discover is one of the five, not a page of its own */
body:has(.nav-swipe:not([hidden])) #nav-bar { z-index: 42; }
/* a scene of a workshop or a flight takes the whole screen */
body:has(.island, .survey-scene) #nav-bar, body:has(.island, .survey-scene) #nav-next { display: none; }
#nav-sheet[hidden] { display: none; }
#nav-sheet header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: calc(16px + env(safe-area-inset-top)) 0 14px; background: #02040a; }
#nav-sheet h2 { margin: 0; font-size: 1.6rem; font-weight: 650; letter-spacing: -0.015em; }
#nav-sheet h2 small { margin-left: 10px; font-size: 0.9rem; font-weight: 500; color: #c4d0e2; letter-spacing: 0; }
#nav-sheet header button { min-height: 40px; border: 1px solid rgba(220, 232, 250, 0.22); background: none; color: #e6f0ff; border-radius: 999px; padding: 0 16px; font: inherit; font-size: 0.9rem; cursor: pointer; }
#nav-sheet h3 { margin: 24px 0 10px; padding-top: 8px; border-top: 3px solid rgba(220, 232, 250, 0.28); font-size: 0.8rem; font-weight: 600; letter-spacing: 0.22em; text-transform: uppercase; color: #9cc8ff; }
#nav-sheet .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; }
#nav-sheet .card { position: relative; aspect-ratio: 3 / 4; padding: 0; border: 0; border-radius: 12px; overflow: hidden; background: #0b1220; color: #fff; text-align: left; cursor: pointer; }
#nav-sheet .card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
#nav-sheet .card span { position: absolute; left: 0; right: 0; bottom: 0; padding: 28px 8px 8px; background: linear-gradient(transparent, rgba(0, 0, 0, 0.88)); font: inherit; font-size: 0.78rem; font-weight: 600; line-height: 1.2; }
#nav-sheet .card b { position: absolute; top: 6px; left: 6px; padding: 2px 7px; border-radius: 999px; background: rgba(0, 0, 0, 0.6); font-size: 0.7rem; font-weight: 600; }
`;

export function initNavDraft({ getLang, list, open, area, closePanel, home, barMode, learn }) {
  const t = () => TEXT[getLang()] ?? TEXT.en;
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const button = (props, fn) => {
    const b = el("button", { type: "button", ...props });
    b.addEventListener("click", fn);
    return b;
  };
  document.head.append(el("style", { textContent: CSS }));
  // the colours of the journey on My Universe too (navdraft.css, made by a script from style.css)
  document.body.classList.add("nav-draft");
  document.head.append(el("link", { rel: "stylesheet", href: "navdraft.css" }));
  const sheet = el("div", { id: "nav-sheet", hidden: true });
  const bar = el("nav", { id: "nav-bar" });
  const isDone = (id) => {
    try {
      return (JSON.parse(localStorage.getItem("discoveries-done")) ?? []).includes(id);
    } catch {
      return false;
    }
  };
  const feed = initNavFeed({ getLang, list, openEntry: open, isDone });
  const sims = initNavSims({ getLang, area }); // Simulationen as a swipe view too (navsims.js)

  // every experience as a small picture, by chapter; a tap goes to it in the swipe view
  feed.onGrid(async () => {
    const items = await feed.items();
    const head = el("header");
    const h = el("h2", { textContent: t().title });
    h.append(el("small", { textContent: String(items.length) }));
    head.append(h, button({ textContent: t().close }, () => (sheet.hidden = true)));
    const parts = [head];
    let grid = null;
    let key = null;
    items.forEach((item, i) => {
      if (item.key !== key) {
        key = item.key;
        grid = el("div", { className: "grid" });
        parts.push(el("h3", { textContent: item.group }), grid);
      }
      const card = button({ className: "card" }, () => {
        sheet.hidden = true;
        feed.open(item.id);
      });
      card.append(el("img", { loading: "lazy", alt: "", src: item.small ?? `images/feed/${item.id}.webp` }), el("b", { textContent: String(i + 1) }), el("span", { textContent: item.title }));
      grid.append(card);
    });
    sheet.replaceChildren(...parts);
    sheet.hidden = false;
    sheet.scrollTop = 0;
  });

  // which button is lit: the area open in My Universe, the swipe view, or else the map
  let active = "start";
  const panel = document.getElementById("profile-panel");
  const feedBox = () => document.getElementById("nav-feed");
  const light = () => {
    if (feedBox() && !feedBox().hidden) active = "discover";
    else if (sims?.isOpen()) active = "sims";
    else if (panel.hidden) active = "start";
    for (const b of bar.children) b.classList.toggle("on", b.dataset.key === active);
    if (active === "start") drawNext();
    const self = active === "self" && !panel.hidden;
    document.body.classList.toggle("nav-self", self);
    document.body.classList.toggle("nav-page", !panel.hidden && (active === "learn" || self)); // Learn and You: pages over the whole screen
    learnHome();
    if (self) drawYou();
    // the title of the page is the name of the point of the bar (auth.js writes "My Universe" when it opens the panel)
    pageTitle = !panel.hidden && (active === "learn" || active === "self") ? t()[active] : "";
    if (pageTitle) document.getElementById("profile-title").textContent = pageTitle;
  };
  let pageTitle = "";
  // Learn: while its list is shown (not a path, a step or the test of learn.js), the new page stands in its place
  const learnBox = el("div", { id: "nav-learn" });
  const lt = () => LEARN_TEXT[getLang()] ?? LEARN_TEXT.en;
  const pic = (id) => el("img", { alt: "", loading: "lazy", src: `images/feed/${PATH_PIC[id]}.webp` });
  const goLearn = (fn) => (fn(), area("learn"), panel.scrollTo({ top: 0 }));
  function learnHome() {
    const home = !!learn && active === "learn" && !panel.hidden && !!panel.querySelector("#universe-body .uni-found");
    document.body.classList.toggle("nav-learn-home", home);
    if (home) drawLearn();
  }
  function drawLearn() {
    const tx = t();
    const words = lt();
    const paths = Object.fromEntries(learn.paths().map((p) => [p.id, p]));
    const doneAll = Object.values(paths).reduce((n, p) => n + p.done, 0);
    const last = paths[learn.pathNow?.()];
    const testDue = last && last.done === last.all && !last.passed ? last.id : null;
    const step = testDue ? null : learn.current();
    const cur = testDue ? { path: testDue } : step;
    const nodes = [];
    if (cur) {
      const steps = PATHS[cur.path].steps;
      const n = steps.indexOf(cur.step) + 1;
      // the next step, big: for somebody new the first step of the first path, so there is one clear way in (after the last step: the test)
      const card = button({ className: "next" }, () => goLearn(() => (testDue ? learn.openTest(testDue) : learn.openStep(cur.step))));
      const text = el("span", { className: "t" });
      text.append(
        el("small", { textContent: doneAll ? tx.learnNext : tx.learnFirst }),
        el("strong", { textContent: testDue ? tx.learnTest : cur.title }),
        el("span", { textContent: testDue ? `${words.paths[cur.path].title} · ${tx.testQ(PATHS[cur.path].testSize)}` : `${words.paths[cur.path].title} · ${tx.stepOf(n, steps.length)} · ${tx.mins(Math.round(PATHS[cur.path].minutes / steps.length))}` }),
        el("span", { className: "pill", textContent: `${testDue ? tx.learnTestGo : doneAll ? tx.learnGo : tx.learnBegin} ›` }),
      );
      card.append(pic(cur.path), text);
      nodes.push(card);
      // the path as a line of stations: done, the one that is next, the ones that wait, and the final test at its end
      const done = new Set(learn.stepsDone?.(cur.path) ?? []);
      const line = el("ol", { className: "line" });
      steps.forEach((s, i) => {
        const li = el("li", { className: done.has(s) ? "done" : s === cur.step ? "now" : "" });
        const b = button({}, () => goLearn(() => learn.openStep(s)));
        b.append(el("i", { textContent: done.has(s) ? "✓" : String(i + 1) }), el("span", { textContent: words.steps[s]?.title ?? s }));
        li.append(b);
        line.append(li);
      });
      // the final test at the end of the line: open once all the steps are done
      const ready = done.size === steps.length;
      const goal = el("li", { className: `goal${paths[cur.path]?.passed ? " done" : ready ? " now" : ""}` });
      const gb = button({}, () => goLearn(() => learn.openTest(cur.path)));
      gb.disabled = !ready;
      gb.append(el("i", { textContent: "★" }), el("span", { textContent: ready ? tx.learnTest : tx.learnTestLocked(steps.length) }));
      goal.append(gb);
      line.append(goal);
      nodes.push(el("h3", { textContent: `${tx.learnPath}: ${words.paths[cur.path].title}` }), el("p", { className: "sub", textContent: doneAll ? tx.learnDoneN(doneAll) : words.paths[cur.path].goal }), line);
    }
    // all the paths, a row of pictures for every part of the plan
    nodes.push(el("h3", { textContent: tx.learnAll }));
    for (const part of PARTS) {
      const row = el("div", { className: "row" });
      for (const id of part.paths) {
        const p = paths[id];
        if (!p) continue;
        const c = button({ className: `path${p.passed ? " passed" : ""}` }, () => goLearn(() => learn.open(id)));
        c.append(pic(id), el("strong", { textContent: p.title }), el("small", { textContent: p.passed ? `✓ ${tx.learnPassed}` : p.done ? `${p.done} ${tx.of} ${p.all}` : tx.stepsN(p.all) }));
        row.append(c);
      }
      nodes.push(el("h4", { textContent: words.parts?.[part.id] ?? part.id }), row);
    }
    learnBox.replaceChildren(...nodes);
  }
  // the big moment at the top of You: your weight on Mars (youworlds.js keeps height and weight in this browser), or the question for it
  const you = el("div", { id: "nav-you" });
  function drawYou() {
    const tx = t();
    let w = 0;
    try {
      w = Number(JSON.parse(localStorage.getItem(BODY_KEY))?.weight) || 0;
    } catch {}
    const on = (g) => Math.round((w * g) / GRAVITY.Earth);
    const text = el("div", { className: "t" });
    const go = button({ textContent: `${w ? tx.youGo : tx.youAskGo} ›` }, () => {
      // with a weight: to the worlds below; without: into the field of the weight (the second number in "Your details", aboutyou.js)
      const target = w ? panel.querySelector(".you-worlds") : panel.querySelectorAll(".about-you input[type=number]")[1];
      target?.scrollIntoView({ behavior: "smooth", block: w ? "start" : "center" });
      if (!w) setTimeout(() => target?.focus({ preventScroll: true }), 450);
    });
    text.append(el("small", { textContent: tx.youKicker }), el("strong", { textContent: w ? `${on(GRAVITY.Mars)} kg` : tx.youAsk }), el("p", { textContent: w ? tx.youLine(on(GRAVITY.Moon)) : tx.youAskLine }), go);
    you.replaceChildren(el("img", { alt: "", src: "images/feed/mars-megaflood.webp" }), text);
  }
  // a weight typed in below changes the number at the top
  const redrawYou = () => document.body.classList.contains("nav-self") && setTimeout(drawYou, 60);
  // the card "Next": the first experience not yet entered, in the order of the swipe view (the journey first); a tap goes straight in
  const nextCard = el("button", { id: "nav-next", type: "button", hidden: true });
  async function drawNext() {
    const items = await feed.items();
    const seen = seenSet();
    const item = items.find((x) => !seen.has(x.id) && !(x.entry && isDone(x.id)));
    if (!item) return void (nextCard.hidden = true);
    const group = items.filter((x) => x.key === item.key);
    const text = el("span", { className: "t" });
    text.append(
      el("small", { textContent: `${t().next} · ${item.group} ${group.indexOf(item) + 1} ${t().of} ${group.length}` }),
      el("strong", { textContent: item.title }),
      // a discovery says its one sentence here: its short hook often said the title again ("Die Höhle unter dem Mond", "Eine Höhle auf dem Mond")
      el("span", { textContent: item.entry?.summary?.[getLang()] ?? item.entry?.summary?.en ?? item.hook }),
    );
    const go = el("span", { className: "go", innerHTML: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>' });
    nextCard.replaceChildren(el("img", { alt: "", src: `images/feed/${item.id}.webp` }), text, go);
    nextCard.setAttribute("aria-label", `${t().next}: ${item.title}`);
    nextCard.onclick = () => feed.play(item.id, () => ((active = "start"), light()));
    nextCard.hidden = false;
  }
  const shutAll = () => {
    feed.close();
    sims?.close();
    sheet.hidden = true;
  };
  const ACTIONS = {
    start: (again) => {
      shutAll();
      closePanel();
      if (again) home(); // a second tap flies back to the whole view
    },
    discover: () => (closePanel(), sims.close(), (sheet.hidden = true), feed.open()),
    learn: (again) => (shutAll(), again && learn?.home(), area("learn"), again && panel.scrollTo({ top: 0 })),
    sims: () => (feed.close(), (sheet.hidden = true), sims.open()),
    self: () => (shutAll(), area("self")),
  };
  const draw = () =>
    bar.replaceChildren(
      ...Object.entries(ACTIONS).map(([key, fn]) => {
        const b = button({}, () => {
          const again = active === key && (key !== "start" || panel.hidden);
          active = key;
          fn(again);
          setTimeout(light, 0);
        });
        b.dataset.key = key;
        b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[key]}</svg>`;
        b.append(el("span", { textContent: t()[key] }));
        return b;
      }),
    );
  draw();
  light();
  barMode();
  // the sign-in stands at the top of "You" (it was at the very bottom): the box of auth.js moves above the areas
  panel.insertBefore(document.getElementById("account-box"), document.getElementById("universe-body"));
  panel.insertBefore(you, document.getElementById("account-box"));
  panel.insertBefore(learnBox, document.getElementById("universe-body"));
  new MutationObserver(() => learnHome()).observe(document.getElementById("universe-body"), { childList: true });
  for (const type of ["click", "change", "submit"]) panel.addEventListener(type, redrawYou);
  // (auth.js may write its title after the bar: the title of the point is kept)
  const title = document.getElementById("profile-title");
  new MutationObserver(() => pageTitle && title.textContent !== pageTitle && (title.textContent = pageTitle)).observe(title, { childList: true });
  new MutationObserver(light).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  addEventListener("nav-feed-closed", () => setTimeout(light, 0));
  document.getElementById("lang").addEventListener("change", () => (draw(), light()));
  addEventListener("keydown", (e) => e.key === "Escape" && (sheet.hidden = true));

  // "Test" (the user test of usertest.js) is a row of the menu under "About the page", below "Report a bug or an idea": in the top bar a new
  // visitor did not know what it was. The row presses the old button, which stays hidden, and goes with it once the test is done.
  const testButton = document.getElementById("test-button");
  const feedbackRow = document.getElementById("feedback-link")?.parentElement;
  if (testButton && feedbackRow) {
    const testLink = el("a", { href: "#", id: "menu-test" });
    const testRow = el("p");
    testRow.append(testLink);
    feedbackRow.after(testRow);
    const drawTest = () => {
      testLink.textContent = t().testRow;
      testRow.hidden = testButton.hidden;
    };
    testLink.addEventListener("click", (e) => (e.preventDefault(), testButton.click()));
    new MutationObserver(drawTest).observe(testButton, { attributes: true, attributeFilter: ["hidden"] });
    document.getElementById("lang").addEventListener("change", drawTest);
    drawTest();
  }

  // The back gesture of a phone (and the back button of the browser): one layer closes per back. First the scene on top (by its own close
  // button, so only it closes), then the grid, then a step or a path of Learn, then the point of the bar (back to Start). Only at Start with
  // nothing open does back leave the site. While something is open, one entry of our own stands in the history; back takes it away.
  const COVERS = ".island, .survey-scene, .st-scene, .bb-film, .kl-view";
  const MAP_LAYERS = '#info:not([hidden]), #story:not([hidden]), #trip-hud:not([hidden]), #tour:not([hidden]), #welcome:not([hidden]), #dpath:not([hidden]), #pick-hint:not([hidden]), #search-results:not([hidden]), [id$="-panel"]:not([hidden]):not(#profile-panel), .hero:not(.hero-leaving)';
  const shown = (sel) => [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length > 0);
  const atRoot = () => !shown(COVERS) && feedBox().hidden && !sims.isOpen() && sheet.hidden && panel.hidden && !shown(MAP_LAYERS);
  const arm = () => !atRoot() && !history.state?.navDraft && history.pushState({ ...(history.state ?? {}), navDraft: 1 }, "");
  const escape = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  const toStart = () => {
    active = "start";
    shutAll();
    closePanel();
    setTimeout(light, 0);
  };
  function backStep() {
    const cover = shown(COVERS);
    if (cover) {
      const box = cover.closest(".island") ?? cover;
      const x = box.querySelector(".island-close") ?? [...box.querySelectorAll("button")].find((b) => /close|schlie|^[×✕]$/i.test(`${b.getAttribute("aria-label") ?? ""} ${b.className} ${b.textContent.trim()}`.trim()));
      return x ? x.click() : escape(); // (a scene without such a button closes on Escape, as on a computer)
    }
    if (!sheet.hidden) return void (sheet.hidden = true);
    if (!feedBox().hidden || sims.isOpen()) return toStart();
    if (!panel.hidden) {
      if (active === "learn" && !document.body.classList.contains("nav-learn-home")) return void (learn?.home(), area("learn"), panel.scrollTo({ top: 0 }));
      return toStart();
    }
    const search = shown("#search-panel:not([hidden])"); // (the search closes on Escape only in its own field)
    if (search) return void (search.hidden = true);
    if (shown(MAP_LAYERS)) escape();
  }
  addEventListener("popstate", (e) => {
    if (e.state?.navDraft) return; // forward again onto our own entry: nothing to close
    backStep();
    setTimeout(arm, 600);
  });
  // something opened: a tap (the bar, a card, the map) or a scene laid over the page
  addEventListener("click", () => setTimeout(arm, 400), true);
  // and when a scene or the first screen leaves, the card "Next" of Start is drawn again (the Big Bang film and a chapter count as seen)
  let redraw = 0;
  new MutationObserver(() => {
    setTimeout(arm, 50);
    clearTimeout(redraw);
    redraw = setTimeout(() => active === "start" && panel.hidden && drawNext(), 300);
  }).observe(document.body, { childList: true });
  document.body.append(nextCard, bar, sheet);
}
