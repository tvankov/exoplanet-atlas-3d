// The top of "You in the cosmos": everything one can fill in, in one place, then a summary of all the results to hear and a short text to
// post. Everything is worked out in this browser. The text to post carries no date, time or place of birth, no height and no weight; it is
// only copied or shared when the visitor presses the button.

import { storeBirthDate, storedBirthDate } from "./birthsky.js";
import { GRAVITY, jumpOn, BODY_KEY, readBody } from "./youworlds.js";
import { speakButton } from "./speak.js";
import { disclosure } from "./disclosure.js";
import { track } from "./stats.js";

const SITE_LINK = "https://space.todorvankov.com";

// The next birthday on a planet: the next time a whole number of its years is full. birth and now in milliseconds, years: its year in
// Earth years.
export function nextBirthday(birth, years, now) {
  const year = years * 365.25 * 864e5;
  const age = Math.floor((now - birth) / year) + 1;
  const at = birth + age * year;
  return { age, at, days: Math.max(0, Math.ceil((at - now) / 864e5)) };
}

const WORDS = {
  en: {
    title: "Your details", date: "Date of birth", height: "Height (cm)", weight: "Weight (kg)", jump: "Jump (cm)", calc: "Calculate",
    more: "Hour and place of birth (for the ascendant)", privacy: "Stays in this browser, nothing is sent.", summary: "Your summary", post: "Text to post", copy: "Copy", copied: "Copied", share: "Share",
    age: (n) => `You are ${n} years old on Earth.`, ages: (list) => `Counted in the years of other planets you are ${list}.`, agePart: (name, v) => `${v} on ${name}`,
    star: (name, ly) => `Your star is ${name}, ${ly} light years away: its light set off about when you were born.`,
    sign: (a, b) => `Astrology calls you ${a}; on your birthday the Sun really stood in ${b}.`,
    weights: (moon, mars) => `Your scale would show ${moon} kg on the Moon and ${mars} kg on Mars.`, jumps: (moon, mars) => `Your jump would reach ${moon} cm on the Moon and ${mars} cm on Mars.`,
    postText: (p) => [`🚀 My numbers from space:`, p.mercury && `On Mercury I would be ${p.mercury} years old.`, p.jump && `On the Moon I would jump ${p.jump} cm high.`, p.star && `My star is ${p.star}: its light travelled about my whole life to reach me.`, `Find yours, fly to real planets and stars in 3D:`].filter(Boolean).join("\n"),
    moon: "Moon",
    next: "Your next space birthday", nextLine: (planet, age) => `On ${planet} you turn ${age}`, when: (date, days) => `${date}, in ${days} days`, all: "All planets",
  },
  de: {
    title: "Deine Angaben", date: "Geburtsdatum", height: "Größe (cm)", weight: "Gewicht (kg)", jump: "Sprung (cm)", calc: "Ausrechnen",
    more: "Geburtszeit und Geburtsort (für den Aszendenten)", privacy: "Bleibt in diesem Browser, nichts wird gesendet.", summary: "Deine Zusammenfassung", post: "Text zum Posten", copy: "Kopieren", copied: "Kopiert", share: "Teilen",
    age: (n) => `Auf der Erde bist du ${n} Jahre alt.`, ages: (list) => `In den Jahren anderer Planeten gezählt bist du ${list}.`, agePart: (name, v) => `auf ${name} ${v}`,
    star: (name, ly) => `Dein Stern ist ${name}, ${ly} Lichtjahre entfernt: Sein Licht ist etwa bei deiner Geburt gestartet.`,
    sign: (a, b) => `Die Astrologie nennt dich ${a}, wirklich stand die Sonne an deinem Geburtstag im Sternbild ${b}.`,
    weights: (moon, mars) => `Deine Waage würde auf dem Mond ${moon} kg zeigen und auf dem Mars ${mars} kg.`, jumps: (moon, mars) => `Dein Sprung würde auf dem Mond ${moon} cm erreichen und auf dem Mars ${mars} cm.`,
    postText: (p) => [`🚀 Meine Zahlen aus dem All:`, p.mercury && `Auf dem Merkur wäre ich ${p.mercury} Jahre alt.`, p.jump && `Auf dem Mond würde ich ${p.jump} cm hoch springen.`, p.star && `Mein Stern ist ${p.star}: Sein Licht war etwa mein ganzes Leben lang zu mir unterwegs.`, `Finde deine Zahlen und flieg in 3D zu echten Planeten und Sternen:`].filter(Boolean).join("\n"),
    moon: "Mond",
    next: "Dein nächster Weltraumgeburtstag", nextLine: (planet, age) => `Auf ${planet} wirst du ${age}`, when: (date, days) => `am ${date}, noch ${days} Tage`, all: "Alle Planeten",
  },
  ja: {
    title: "あなたの情報", date: "生年月日", height: "身長 (cm)", weight: "体重 (kg)", jump: "ジャンプ (cm)", calc: "計算する",
    more: "出生時刻と出生地（アセンダント用）", privacy: "このブラウザーだけに残り、送信されません。", summary: "まとめ", post: "投稿用の文章", copy: "コピー", copied: "コピーしました", share: "共有",
    age: (n) => `地球ではあなたは${n}歳です。`, ages: (list) => `ほかの惑星の年で数えると、${list}です。`, agePart: (name, v) => `${name}で${v}歳`,
    star: (name, ly) => `あなたの星は${ly}光年先の${name}です。その光はあなたが生まれたころに出発しました。`,
    sign: (a, b) => `占星術では${a}ですが、誕生日の太陽は実際には${b}にありました。`,
    weights: (moon, mars) => `体重計は月で${moon} kg、火星で${mars} kgを示します。`, jumps: (moon, mars) => `ジャンプは月で${moon} cm、火星で${mars} cmに届きます。`,
    postText: (p) => [`🚀 宇宙でのわたしの数字:`, p.mercury && `水星ではわたしは${p.mercury}歳。`, p.jump && `月では${p.jump} cmジャンプできます。`, p.star && `わたしの星は${p.star}です。`, `あなたの数字を見つけて、本物の惑星と星へ3Dで飛ぼう:`].filter(Boolean).join("\n"),
    moon: "月",
    next: "次の宇宙の誕生日", nextLine: (planet, age) => `${planet}で${age}歳になります`, when: (date, days) => `${date}、あと${days}日`, all: "すべての惑星",
  },
  bg: {
    title: "Твоите данни", date: "Дата на раждане", height: "Ръст (см)", weight: "Тегло (кг)", jump: "Скок (см)", calc: "Изчисли",
    more: "Час и място на раждане (за асцендента)", privacy: "Остава в този браузър, нищо не се изпраща.", summary: "Твоето обобщение", post: "Текст за публикуване", copy: "Копирай", copied: "Копирано", share: "Сподели",
    age: (n) => `На Земята си на ${n} години.`, ages: (list) => `В години на други планети си ${list}.`, agePart: (name, v) => `на ${name} ${v}`,
    star: (name, ly) => `Твоята звезда е ${name}, на ${ly} светлинни години: светлината ѝ е тръгнала горе-долу при раждането ти.`,
    sign: (a, b) => `Астрологията те нарича ${a}, а на рождения ти ден Слънцето всъщност е било в ${b}.`,
    weights: (moon, mars) => `Кантарът би показал ${moon} кг на Луната и ${mars} кг на Марс.`, jumps: (moon, mars) => `Скокът ти би стигнал ${moon} см на Луната и ${mars} см на Марс.`,
    postText: (p) => [`🚀 Моите числа от космоса:`, p.mercury && `На Меркурий щях да съм на ${p.mercury} години.`, p.jump && `На Луната щях да скачам ${p.jump} см.`, p.star && `Моята звезда е ${p.star}.`, `Открий своите числа и лети в 3D до истински планети и звезди:`].filter(Boolean).join("\n"),
    moon: "Луна",
    next: "Следващият ти космически рожден ден", nextLine: (planet, age) => `На ${planet} ставаш на ${age}`, when: (date, days) => `на ${date}, след ${days} дни`, all: "Всички планети",
  },
};

export function aboutYou({ lang, myStar, birthSky, onChange, onBirth }) {
  const tx = WORDS[lang] ?? WORDS.en;
  const el = (tag, cls, content) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content != null) e.textContent = content;
    return e;
  };
  const button = (label, cls, fn) => {
    const b = el("button", cls, label);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  };
  const fmt = (x, digits = 0) => x.toLocaleString(lang, { maximumFractionDigits: digits });
  const body = readBody();
  const birth = storedBirthDate();

  // everything to fill in
  const fields = el("section", "uni-section about-you");
  fields.append(el("h3", "", tx.title));
  const form = el("form", "you-form");
  const field = (label, type, value, low, high) => {
    const wrap = el("label", "account-field");
    const input = el("input");
    input.type = type;
    if (low != null) input.min = low;
    if (high != null) input.max = high;
    input.value = value ?? "";
    wrap.append(el("span", "", label), input);
    form.append(wrap);
    return input;
  };
  const date = field(tx.date, "date", birth ? `${birth.year}-${String(birth.month).padStart(2, "0")}-${String(birth.day).padStart(2, "0")}` : "", "1900-01-01", new Date().toISOString().slice(0, 10));
  const numbers = [["height", tx.height, 50, 250], ["weight", tx.weight, 10, 300], ["jump", tx.jump, 5, 150]].map(([key, label, low, high]) => [key, field(label, "number", body[key], low, high), low, high]);
  const timePlace = birthSky?.profileFields?.() ?? null;
  if (timePlace) {
    const box = disclosure("about-time", tx.more, timePlace.nodes);
    box.classList.add("about-time");
    form.append(box);
  }
  const submit = el("button", "uni-primary", tx.calc);
  submit.type = "submit";
  form.append(submit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const next = Object.fromEntries(numbers.map(([key, input, low, high]) => {
      const v = Number(input.value || NaN);
      return [key, v >= low && v <= high ? v : null];
    }));
    next.jump ??= 40;
    try {
      localStorage.setItem(BODY_KEY, JSON.stringify(next));
    } catch {
      // storage blocked: nothing is remembered
    }
    if (timePlace && !timePlace.save()) return;
    if (date.value && storeBirthDate(date.value)) onBirth?.();
    onChange?.();
  });
  fields.append(form, el("p", "hint", tx.privacy));

  // the summary of all the results
  const star = birth ? myStar?.facts?.() : null;
  const signs = birth ? birthSky?.facts?.() : null;
  const g = GRAVITY;
  const lines = [];
  if (star) {
    lines.push(tx.age(fmt(Math.floor(star.age))));
    lines.push(tx.ages(star.ages.map((p) => tx.agePart(p.name, p.value)).join(", ")));
    if (star.host) lines.push(tx.star(star.host.name, fmt(star.host.dist, 1)));
  }
  if (signs) lines.push(tx.sign(signs.sign, signs.real));
  if (body.weight) lines.push(tx.weights(fmt((body.weight * g.Moon) / g.Earth, 1), fmt((body.weight * g.Mars) / g.Earth, 1)));
  lines.push(tx.jumps(fmt(jumpOn(body.jump, g.Moon)), fmt(jumpOn(body.jump, g.Mars))));
  if (!birth && !body.weight) return [fields]; // nothing of one's own to sum up yet
  // the countdown: on which planet one has the next birthday, and when (worked out here from the date of birth and the length of its year)
  const upcoming = [];
  if (birth && star) {
    const born = Date.UTC(birth.year, birth.month - 1, birth.day);
    const list = star.ages.map((p) => ({ name: p.name, ...nextBirthday(born, p.years, Date.now()) })).sort((a, b) => a.at - b.at);
    const line = (p) => `${tx.nextLine(p.name, fmt(p.age))} ${tx.when(new Date(p.at).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), fmt(p.days))}.`;
    const box = el("section", "uni-section about-next");
    box.append(el("h3", "", tx.next), el("p", "about-days", fmt(list[0].days)), el("p", "", line(list[0])), disclosure("about-next", tx.all, list.slice(1).map((p) => el("p", "", line(p)))));
    upcoming.push(box);
  }
  const summary = el("section", "uni-section about-summary");
  summary.append(disclosure("about-summary", tx.summary, lines.map((line) => el("p", "", line))), speakButton(lang, lines, "about-you"));

  const text = `${tx.postText({ mercury: star?.ages.find((p) => p.id === "Mercury")?.value, jump: fmt(jumpOn(body.jump, g.Moon)), star: star?.host?.name })}\n${SITE_LINK}\n#SpaceExplorer`;
  const area = el("textarea", "about-post");
  area.readOnly = true;
  area.rows = 8;
  area.value = text;
  area.setAttribute("aria-label", tx.post);
  const row = el("div", "uni-actions");
  // sharing stands out and comes first; where the browser cannot share, copying does
  const copy = button(tx.copy, navigator.share ? "about-copy" : "uni-primary", async () => {
    track("about-copy");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      area.select();
      document.execCommand("copy");
    }
    copy.textContent = tx.copied;
  });
  if (navigator.share) row.append(button(tx.share, "uni-primary", () => (track("about-share"), navigator.share({ text }).catch(() => {}))));
  row.append(copy);
  summary.append(el("h4", "learn-part", tx.post), area, row);
  return [fields, ...upcoming, summary];
}
