// "My Universe": the personal layer over the map. A short, skippable welcome on the first visit (a name and a date of birth,
// both optional; the questions on the interest and on how much the visitor knows were taken out in November 2026: they did little), a greeting at the next visits, and a dashboard in the profile panel: where to continue, the discovery of the day, the missions, the
// favourites and the places seen lately, a few numbers, quick actions, and the profile itself. Everything is built from what the log already knows
// (explorer.js) and stays in this browser, and in the account if there is one. Nothing is asked that the page does not use; the map stays free.
// The text of the profile fields: profile.js.

import { track } from "./stats.js";
import { worldsSection } from "./youworlds.js";
import { aboutYou } from "./aboutyou.js";
import { disclosure } from "./disclosure.js";
import { planetCanvas, starCanvas, medalCanvas, roundRect, drawCertificate, sharePicture, SITE } from "./sharecard.js";
import { dockPicture } from "./dockart.js";
import { storeBirthDate, storedBirthDate, KEY as BIRTH_KEY } from "./birthsky.js";
import { dayNumber } from "./daily.js";
import { simsArea } from "./sims.js";
import { registerMission } from "./hub.js";

export const UNIVERSE_TEXT = {
  en: {
    title: "My Universe",
    areas: { home: "Overview", sims: "Simulations", explore: "Explore", learn: "Learn", self: "You in the cosmos", selfShort: "You", collection: "Collection", certs: "Certificates" },
    tileSub: { sims: "Build a rocket, and more to come", explore: "Discoveries to fly to, and the sky events", learn: "Learning paths and quizzes", self: "Your star, your age on the planets, the sky at your birth", collection: "Progress, badges, certificates, favourites and journal", certs: "Your learning certificates" },
    yourStar: (name) => `Your star: ${name}`,
    paths: "Learning paths", learnSoon: "The first learning path, Our Solar System, is being built: short steps with a goal, a task in the 3D view and a test.",
    practice: "Quizzes and practice", qZone: "Habitable zone quiz", qZoneSub: "Which planet lies in the green zone of its star?", qDaily: "Question of the day", qDailySub: "One question every day, with the answer explained",
    selfIntro: "What the universe has to do with you, worked out from real data.",
    selfSoon: "Coming: topics about identity, perception, consciousness, emotions, connection and meaning, with science, open questions and your own thoughts clearly apart.",
    certIntro: "When you finish a learning path and pass its final test, you get a Space Explorer learning certificate here.",
    certRule: "The rule: every required step done and at least 70 % in the final test. A certificate is a private confirmation of what you learned, not an accredited qualification.",
    certNone: "No certificate yet.",
    certSome: "Your certificates, and what there is still to earn. Share one as a picture, with your name from the profile.",
    certHeading: "Learning certificate", certConfirms: "This confirms that", certCompleted: "has completed the learning path",
    certScoreLine: (p, d) => (d ? `with ${p} % in the final test, on ${d}` : `with ${p} % in the final test`),
    certPrivate: "A private confirmation of what was learned in Space Explorer, not an accredited qualification.",
    certNoName: "an explorer", certShare: "Share as a picture", certOpen: "To the learning path",
    certPassed: (p, d) => (d ? `Passed with ${p} % · ${d}` : `Passed with ${p} %`), certMissing: (d, all) => `${d} of ${all} steps · final test still open`,
    certMessage: (title) => `I passed the learning path "${title}" in Space Explorer. Try it yourself:`,
    certFoundTitle: "Foundations of Planetary Science", certFoundGoal: "Our Solar System, Alpha Centauri, exoplanets and the search for habitable worlds",
    certFoundCompleted: "has completed all four foundation learning paths",
    certFoundScore: (p, d) => (d ? `with an average of ${p} % in the final tests, on ${d}` : `with an average of ${p} % in the final tests`),
    certFoundPassed: (p, d) => (d ? `All four passed, on average ${p} % · ${d}` : `All four passed, on average ${p} %`),
    certFoundMissing: (d, all) => `${d} of ${all} learning paths passed`, certFoundOpen: "To the next learning path",
    certFoundMessage: (title) => `I completed "${title}" in Space Explorer: four learning paths, from the Solar System to habitable worlds. Try it yourself:`,
    certShareMenu: "Share", certSharePicture: "Share the picture", certSavePicture: "Save the picture", certLinkedInProfile: "Add to my LinkedIn profile",
    certLinkedInPost: "Post on LinkedIn", certMail: "E-mail", certCopy: "Copy the link", certCopied: "Link copied.",
    certLinkHint: "The link leads straight to this learning path, so that others can try it.",
    heroBack: (name) => (name ? `Welcome back, ${name}` : "Welcome back"),
    progress: "Your progress",
    barExplore: (d, a) => `${d} of ${a} discoveries explored`, barLearn: (d, a) => `${d} of ${a} learning steps done`,
    hello: (name) => (name ? `Welcome, ${name}` : "Welcome, Explorer"),
    back: (name) => (name ? `Welcome back, ${name}.` : "Welcome back."),
    levelLine: (level, xp) => `Level ${level} · ${xp} XP`,
    daily: "Discovery of the day", open: "Open",
    missions: "Missions", missionsLine: (done, total) => `${done} of ${total} done`, nextMission: (label) => `Next: ${label}`, allDone: "All missions done.",
    discoveries: "Your discoveries", favourites: "Favourites", recent: "Seen lately", emptyDiscoveries: "Planets that you save or look at appear here.",
    statPlanets: "Planets seen", statFavourites: "Favourites", statMissions: "Missions finished", statBadges: "Badges",
    quick: "Quick actions", qMissions: "Missions and badges", qSky: "Sky events", qZodiac: "Zodiac signs",
    qSkySub: "Eclipses, meteor showers and more, with a countdown", quickNew: "New today", qFlight: "Flight of the day", qDaily: "Discovery of the day", qZodiacSub: "The twelve constellations in 3D, with a quiz",
    journalSub: (n, c) => `${n} ${n === 1 ? "note" : "notes"} · ${c} ${c === 1 ? "collection" : "collections"}`,
    profileSub: "Name and date of birth",
    profile: "Your profile", name: "Your name", nameHint: "This is how you are greeted. Empty: your user name. No real name needed.",
    interest: "What would you like to discover?", level: "How much do you know?",
    interests: { planets: "Planets of the Solar System", exoplanets: "Exoplanets", stars: "Stars and constellations", events: "Events in the sky" },
    levels: { beginner: "Beginner", advanced: "Advanced", expert: "Expert" },
    interestNote: "Your interest chooses the discovery of the day from the next visit on.",
    save: "Save", saved: "Saved.", reset: "Reset the profile", resetDone: "The profile is reset.",
    privacy: "All of this stays in this browser. With an account it is also saved there, so that it is the same on every device.",
    privacyLink: "Privacy notice",
    birthShort: "Stays in this browser only.",
    birthLabel: "Your date of birth (optional)",
    birthWhy: "So the page can show what the universe has to do with you: your star, your age on Mars, how often the Earth has carried you round the Sun.",
    birthPrivacy: "It stays in this browser only and is never sent, not even with an account.",
    birthAskTitle: "Make it about you",
    onboardTitle: "Welcome, Explorer.",
    onboardText: "The universe is waiting for you. Tell us a little, or skip it: you can change everything later in My Universe.",
    start: "Start exploring", skip: "Skip",
  },
  de: {
    title: "Mein Universum",
    areas: { home: "Übersicht", sims: "Simulationen", explore: "Entdecken", learn: "Lernen", self: "Du im Kosmos", selfShort: "Du", collection: "Sammlung", certs: "Zertifikate" },
    tileSub: { sims: "Bau eine Rakete, weitere folgen", explore: "Entdeckungen zum Hinfliegen und Himmelsereignisse", learn: "Lernpfade und Quiz", self: "Dein Stern, dein Alter auf den Planeten, dein Himmel bei der Geburt", collection: "Fortschritt, Abzeichen, Zertifikate, Favoriten und Journal", certs: "Deine Lernzertifikate" },
    yourStar: (name) => `Dein Stern: ${name}`,
    paths: "Lernpfade", learnSoon: "Der erste Lernpfad, „Unser Sonnensystem“, ist in Arbeit: kurze Schritte mit einem Ziel, einer Aufgabe in der 3D-Ansicht und einem Test.",
    practice: "Quiz und Übungen", qZone: "Quiz zur bewohnbaren Zone", qZoneSub: "Welcher Planet liegt in der grünen Zone seines Sterns?", qDaily: "Frage des Tages", qDailySub: "Jeden Tag eine Frage, mit erklärter Antwort",
    selfIntro: "Was das Universum mit dir zu tun hat, aus echten Daten berechnet.",
    selfSoon: "Bald: Themen über Identität, Wahrnehmung, Bewusstsein, Gefühle, Verbindung und Sinn, mit Wissenschaft, offenen Fragen und deinen eigenen Gedanken klar getrennt.",
    certIntro: "Wenn du einen Lernpfad abschließt und seinen Abschlusstest bestehst, bekommst du hier ein Lernzertifikat von Space Explorer.",
    certRule: "Die Regel: alle Pflichtschritte erledigt und mindestens 70 % im Abschlusstest. Ein Zertifikat bestätigt privat, was du gelernt hast, es ist kein anerkannter Abschluss.",
    certNone: "Noch kein Zertifikat.",
    certSome: "Deine Zertifikate und was es noch zu verdienen gibt. Teile eins als Bild, mit deinem Namen aus dem Profil.",
    certHeading: "Lernzertifikat", certConfirms: "Hiermit wird bestätigt, dass", certCompleted: "den Lernpfad abgeschlossen hat",
    certScoreLine: (p, d) => (d ? `mit ${p} % im Abschlusstest, am ${d}` : `mit ${p} % im Abschlusstest`),
    certPrivate: "Eine private Bestätigung dessen, was in Space Explorer gelernt wurde, kein anerkannter Abschluss.",
    certNoName: "ein Explorer", certShare: "Als Bild teilen", certOpen: "Zum Lernpfad",
    certPassed: (p, d) => (d ? `Bestanden mit ${p} % · ${d}` : `Bestanden mit ${p} %`), certMissing: (d, all) => `${d} von ${all} Schritten · Abschlusstest noch offen`,
    certMessage: (title) => `Ich habe in Space Explorer den Lernpfad „${title}“ bestanden. Probier ihn selbst aus:`,
    certFoundTitle: "Grundlagen der Planetenwissenschaft", certFoundGoal: "Unser Sonnensystem, Alpha Centauri, Exoplaneten und die Suche nach bewohnbaren Welten",
    certFoundCompleted: "alle vier Grundlagen-Lernpfade abgeschlossen hat",
    certFoundScore: (p, d) => (d ? `mit durchschnittlich ${p} % in den Abschlusstests, am ${d}` : `mit durchschnittlich ${p} % in den Abschlusstests`),
    certFoundPassed: (p, d) => (d ? `Alle vier bestanden, im Schnitt ${p} % · ${d}` : `Alle vier bestanden, im Schnitt ${p} %`),
    certFoundMissing: (d, all) => `${d} von ${all} Lernpfaden bestanden`, certFoundOpen: "Zum nächsten Lernpfad",
    certFoundMessage: (title) => `Ich habe in Space Explorer „${title}“ abgeschlossen: vier Lernpfade, vom Sonnensystem bis zu bewohnbaren Welten. Probier es selbst aus:`,
    certShareMenu: "Teilen", certSharePicture: "Bild teilen", certSavePicture: "Bild speichern", certLinkedInProfile: "Zum LinkedIn-Profil hinzufügen",
    certLinkedInPost: "Auf LinkedIn posten", certMail: "E-Mail", certCopy: "Link kopieren", certCopied: "Link kopiert.",
    certLinkHint: "Der Link führt direkt zu diesem Lernpfad, damit andere ihn selbst ausprobieren können.",
    heroBack: (name) => (name ? `Willkommen zurück, ${name}` : "Willkommen zurück"),
    progress: "Dein Fortschritt",
    barExplore: (d, a) => `${d} von ${a} Entdeckungen erkundet`, barLearn: (d, a) => `${d} von ${a} Lernschritten erledigt`,
    hello: (name) => (name ? `Willkommen, ${name}` : "Willkommen, Explorer"),
    back: (name) => (name ? `Willkommen zurück, ${name}.` : "Willkommen zurück."),
    levelLine: (level, xp) => `Stufe ${level} · ${xp} XP`,
    daily: "Entdeckung des Tages", open: "Öffnen",
    missions: "Missionen", missionsLine: (done, total) => `${done} von ${total} erledigt`, nextMission: (label) => `Als Nächstes: ${label}`, allDone: "Alle Missionen erledigt.",
    discoveries: "Deine Entdeckungen", favourites: "Favoriten", recent: "Zuletzt angesehen", emptyDiscoveries: "Planeten, die du speicherst oder ansiehst, erscheinen hier.",
    statPlanets: "Planeten gesehen", statFavourites: "Favoriten", statMissions: "Missionen erledigt", statBadges: "Abzeichen",
    quick: "Schnellzugriff", qMissions: "Missionen und Abzeichen", qSky: "Himmelsereignisse", qZodiac: "Sternzeichen",
    qSkySub: "Finsternisse, Sternschnuppen und mehr, mit Countdown", quickNew: "Neu heute", qFlight: "Flug des Tages", qDaily: "Entdeckung des Tages", qZodiacSub: "Die zwölf Sternbilder in 3D, mit Quiz",
    journalSub: (n, c) => `${n} ${n === 1 ? "Notiz" : "Notizen"} · ${c} ${c === 1 ? "Sammlung" : "Sammlungen"}`,
    profileSub: "Name und Geburtsdatum",
    profile: "Dein Profil", name: "Dein Name", nameHint: "So wirst du begrüßt. Leer: dein Benutzername. Ein echter Name ist nicht nötig.",
    interest: "Was möchtest du entdecken?", level: "Wie viel weißt du schon?",
    interests: { planets: "Planeten des Sonnensystems", exoplanets: "Exoplaneten", stars: "Sterne und Sternbilder", events: "Ereignisse am Himmel" },
    levels: { beginner: "Einsteiger", advanced: "Fortgeschritten", expert: "Experte" },
    interestNote: "Dein Interesse wählt ab dem nächsten Besuch die Entdeckung des Tages.",
    save: "Speichern", saved: "Gespeichert.", reset: "Profil zurücksetzen", resetDone: "Das Profil ist zurückgesetzt.",
    privacy: "Das alles bleibt in diesem Browser. Mit einem Konto wird es zusätzlich dort gespeichert, damit es auf jedem Gerät gleich ist.",
    privacyLink: "Datenschutzerklärung",
    birthShort: "Bleibt nur in diesem Browser.",
    birthLabel: "Dein Geburtsdatum (freiwillig)",
    birthWhy: "Damit dir die Seite zeigt, was das Universum mit dir zu tun hat: dein Stern, dein Alter auf dem Mars, wie oft dich die Erde schon um die Sonne getragen hat.",
    birthPrivacy: "Es bleibt nur in diesem Browser und wird nie gesendet, auch nicht mit einem Konto.",
    birthAskTitle: "Mach es persönlich",
    onboardTitle: "Willkommen, Explorer.",
    onboardText: "Das Universum wartet auf dich. Erzähl uns ein wenig, oder überspringe es: Du kannst alles später in Mein Universum ändern.",
    start: "Los geht's", skip: "Überspringen",
  },
  ja: {
    title: "マイ・ユニバース",
    areas: { home: "概要", sims: "シミュレーション", explore: "探検", learn: "学ぶ", self: "宇宙の中のあなた", selfShort: "あなた", collection: "コレクション", certs: "修了証" },
    tileSub: { sims: "ロケットを作ろう。ほかも準備中です", explore: "飛んで行ける発見と天文現象", learn: "学習コースとクイズ", self: "あなたの星、惑星での年齢、生まれた日の空", collection: "進み具合、バッジ、修了証、お気に入り、ジャーナル", certs: "あなたの修了証" },
    yourStar: (name) => `あなたの星：${name}`,
    paths: "学習コース", learnSoon: "最初の学習コース「私たちの太陽系」を準備中です。目標のある短いステップ、3D表示での課題、テストで構成されます。",
    practice: "クイズと練習", qZone: "ハビタブルゾーン・クイズ", qZoneSub: "恒星のグリーンゾーンにある惑星はどれ？", qDaily: "今日の質問", qDailySub: "毎日ひとつの質問と、答えの解説",
    selfIntro: "宇宙とあなたとの関わりを、実際のデータから計算します。",
    selfSoon: "近日公開：アイデンティティ、知覚、意識、感情、つながり、意味についてのテーマ。科学、未解決の問い、あなた自身の考えをはっきり分けて扱います。",
    certIntro: "学習コースを修了し、最終テストに合格すると、ここにSpace Explorerの修了証が表示されます。",
    certRule: "条件：必須ステップをすべて終え、最終テストで70 %以上。修了証は学んだことを私的に証明するもので、公的に認められた資格ではありません。",
    certNone: "まだ修了証はありません。",
    certSome: "あなたの修了証と、これから手に入れられるもの。プロフィールの名前入りで、画像として共有できます。",
    certHeading: "学習修了証", certConfirms: "以下の者が", certCompleted: "次の学習コースを修了したことを証明します",
    certScoreLine: (p, d) => (d ? `最終テスト${p} %、${d}` : `最終テスト${p} %`),
    certPrivate: "Space Explorerで学んだことを私的に証明するもので、公的に認められた資格ではありません。",
    certNoName: "エクスプローラー", certShare: "画像として共有", certOpen: "学習コースへ",
    certPassed: (p, d) => (d ? `${p} %で合格 · ${d}` : `${p} %で合格`), certMissing: (d, all) => `${all}ステップ中${d}完了 · 最終テストはまだ`,
    certMessage: (title) => `Space Explorerで学習コース「${title}」に合格しました。あなたもやってみませんか：`,
    certFoundTitle: "惑星科学の基礎", certFoundGoal: "私たちの太陽系、ケンタウルス座アルファ星、系外惑星、住める世界さがし",
    certFoundCompleted: "4つの基礎学習コースをすべて修了したことを証明します",
    certFoundScore: (p, d) => (d ? `最終テスト平均${p} %、${d}` : `最終テスト平均${p} %`),
    certFoundPassed: (p, d) => (d ? `4つすべて合格、平均${p} % · ${d}` : `4つすべて合格、平均${p} %`),
    certFoundMissing: (d, all) => `${all}コース中${d}コース合格`, certFoundOpen: "次の学習コースへ",
    certFoundMessage: (title) => `Space Explorerで「${title}」を修了しました。太陽系から住める世界まで、4つの学習コースです。あなたもやってみませんか：`,
    certShareMenu: "共有", certSharePicture: "画像を共有", certSavePicture: "画像を保存", certLinkedInProfile: "LinkedInのプロフィールに追加",
    certLinkedInPost: "LinkedInに投稿", certMail: "メール", certCopy: "リンクをコピー", certCopied: "リンクをコピーしました。",
    certLinkHint: "リンクはこの学習コースに直接つながるので、ほかの人もためせます。",
    heroBack: (name) => (name ? `おかえりなさい、${name}さん` : "おかえりなさい"),
    progress: "あなたの進み具合",
    barExplore: (d, a) => `${a}件中${d}件の発見を探検済み`, barLearn: (d, a) => `${a}ステップ中${d}ステップ完了`,
    hello: (name) => (name ? `ようこそ、${name}さん` : "ようこそ、エクスプローラー"),
    back: (name) => (name ? `おかえりなさい、${name}さん。` : "おかえりなさい。"),
    levelLine: (level, xp) => `レベル${level} · ${xp} XP`,
    daily: "今日の発見", open: "開く",
    missions: "ミッション", missionsLine: (done, total) => `${total}件中${done}件完了`, nextMission: (label) => `次は：${label}`, allDone: "すべてのミッションを完了しました。",
    discoveries: "あなたの発見", favourites: "お気に入り", recent: "最近見たもの", emptyDiscoveries: "保存した惑星や見た惑星がここに表示されます。",
    statPlanets: "見た惑星", statFavourites: "お気に入り", statMissions: "完了したミッション", statBadges: "バッジ",
    quick: "ショートカット", qMissions: "ミッションとバッジ", qSky: "天文イベント", qZodiac: "黄道十二星座",
    qSkySub: "日食・月食や流星群など、カウントダウン付き", quickNew: "今日の新着", qFlight: "今日のフライト", qDaily: "今日の発見", qZodiacSub: "12星座を3Dで、クイズ付き",
    journalSub: (n, c) => `メモ${n}件 · コレクション${c}件`,
    profileSub: "名前と生年月日",
    profile: "プロフィール", name: "あなたの名前", nameHint: "この名前で挨拶します。空欄ならユーザー名です。本名は不要です。",
    interest: "何を発見したいですか？", level: "どのくらい知っていますか？",
    interests: { planets: "太陽系の惑星", exoplanets: "系外惑星", stars: "恒星と星座", events: "空のできごと" },
    levels: { beginner: "初心者", advanced: "中級者", expert: "上級者" },
    interestNote: "次回の訪問から、興味に合わせて今日の発見が選ばれます。",
    save: "保存", saved: "保存しました。", reset: "プロフィールをリセット", resetDone: "プロフィールをリセットしました。",
    privacy: "これらはすべてこのブラウザ内に残ります。アカウントがあれば、そこにも保存され、どの端末でも同じになります。",
    privacyLink: "プライバシーに関する説明",
    birthShort: "このブラウザ内だけに保存されます。",
    birthLabel: "生年月日（任意）",
    birthWhy: "宇宙とあなたとの関わりを見せるためです。あなたの星、火星での年齢、地球があなたを太陽のまわりに何周運んだか。",
    birthPrivacy: "このブラウザ内だけに保存され、アカウントがあっても送信されません。",
    birthAskTitle: "あなたの数字にする",
    onboardTitle: "ようこそ、エクスプローラー。",
    onboardText: "宇宙があなたを待っています。少しだけ教えてください。スキップもでき、あとで「マイ・ユニバース」から変更できます。",
    start: "探検を始める", skip: "スキップ",
  },
  bg: {
    title: "Моята вселена",
    areas: { home: "Преглед", sims: "Симулации", explore: "Откривай", learn: "Учи", self: "Ти в космоса", selfShort: "Ти", collection: "Колекция", certs: "Сертификати" },
    tileSub: { sims: "Построй ракета, предстоят още", explore: "Открития, до които да полетиш, и небесни събития", learn: "Учебни пътеки и викторини", self: "Твоята звезда, възрастта ти на планетите, небето при раждането ти", collection: "Напредък, значки, сертификати, любими и дневник", certs: "Твоите учебни сертификати" },
    yourStar: (name) => `Твоята звезда: ${name}`,
    paths: "Учебни пътеки", learnSoon: "Първата учебна пътека, „Нашата Слънчева система“, се подготвя: кратки стъпки с цел, задача в 3D изгледа и тест.",
    practice: "Викторини и упражнения", qZone: "Викторина за обитаемата зона", qZoneSub: "Коя планета е в зелената зона на звездата си?", qDaily: "Въпрос на деня", qDailySub: "Всеки ден по един въпрос, с обяснен отговор",
    selfIntro: "Какво общо има Вселената с теб, изчислено от истински данни.",
    selfSoon: "Скоро: теми за идентичност, възприятие, съзнание, емоции, връзка и смисъл, като наука, открити въпроси и собствените ти мисли са ясно разделени.",
    certIntro: "Когато завършиш учебна пътека и издържиш финалния ѝ тест, тук получаваш учебен сертификат от Space Explorer.",
    certRule: "Правилото: всички задължителни стъпки са изпълнени и поне 70 % на финалния тест. Сертификатът е лично потвърждение на наученото, а не признат документ за образование.",
    certNone: "Все още няма сертификат.",
    certSome: "Твоите сертификати и какво още можеш да спечелиш. Сподели някой като снимка, с името от профила.",
    certHeading: "Учебен сертификат", certConfirms: "С това се потвърждава, че", certCompleted: "завърши учебната пътека",
    certScoreLine: (p, d) => (d ? `с ${p} % на финалния тест, на ${d}` : `с ${p} % на финалния тест`),
    certPrivate: "Лично потвърждение за наученото в Space Explorer, а не признат документ за образование.",
    certNoName: "изследовател", certShare: "Сподели като снимка", certOpen: "Към учебната пътека",
    certPassed: (p, d) => (d ? `Издържан с ${p} % · ${d}` : `Издържан с ${p} %`), certMissing: (d, all) => `${d} от ${all} стъпки · финалният тест предстои`,
    certMessage: (title) => `Издържах учебната пътека „${title}“ в Space Explorer. Опитай и ти:`,
    certFoundTitle: "Основи на планетологията", certFoundGoal: "Нашата Слънчева система, Алфа Кентавър, екзопланетите и търсенето на обитаеми светове",
    certFoundCompleted: "завърши и четирите основни учебни пътеки",
    certFoundScore: (p, d) => (d ? `със среден резултат ${p} % на финалните тестове, на ${d}` : `със среден резултат ${p} % на финалните тестове`),
    certFoundPassed: (p, d) => (d ? `И четирите издържани, средно ${p} % · ${d}` : `И четирите издържани, средно ${p} %`),
    certFoundMissing: (d, all) => `${d} от ${all} учебни пътеки издържани`, certFoundOpen: "Към следващата учебна пътека",
    certFoundMessage: (title) => `Завърших „${title}“ в Space Explorer: четири учебни пътеки, от Слънчевата система до обитаеми светове. Опитай и ти:`,
    certShareMenu: "Сподели", certSharePicture: "Сподели снимката", certSavePicture: "Запази снимката", certLinkedInProfile: "Добави към профила ми в LinkedIn",
    certLinkedInPost: "Публикувай в LinkedIn", certMail: "Имейл", certCopy: "Копирай връзката", certCopied: "Връзката е копирана.",
    certLinkHint: "Връзката води направо към тази учебна пътека, за да могат и други да я опитат.",
    heroBack: (name) => (name ? `Добре дошъл отново, ${name}` : "Добре дошъл отново"),
    progress: "Твоят напредък",
    barExplore: (d, a) => `${d} от ${a} открития разгледани`, barLearn: (d, a) => `${d} от ${a} учебни стъпки завършени`,
    hello: (name) => (name ? `Добре дошъл, ${name}` : "Добре дошъл, изследователю"),
    back: (name) => (name ? `Добре дошъл отново, ${name}.` : "Добре дошъл отново."),
    levelLine: (level, xp) => `Ниво ${level} · ${xp} XP`,
    daily: "Откритие на деня", open: "Отвори",
    missions: "Мисии", missionsLine: (done, total) => `${done} от ${total} изпълнени`, nextMission: (label) => `Следва: ${label}`, allDone: "Всички мисии са изпълнени.",
    discoveries: "Твоите открития", favourites: "Любими", recent: "Разгледани наскоро", emptyDiscoveries: "Планетите, които запазиш или разгледаш, се появяват тук.",
    statPlanets: "Разгледани планети", statFavourites: "Любими", statMissions: "Изпълнени мисии", statBadges: "Значки",
    quick: "Бързи връзки", qMissions: "Мисии и значки", qSky: "Събития в небето", qZodiac: "Зодиакални знаци",
    qSkySub: "Затъмнения, метеорни потоци и още, с обратно броене", quickNew: "Ново днес", qFlight: "Полет на деня", qDaily: "Откритие на деня", qZodiacSub: "Дванадесетте съзвездия в 3D, с викторина",
    journalSub: (n, c) => `${n} ${n === 1 ? "бележка" : "бележки"} · ${c} ${c === 1 ? "колекция" : "колекции"}`,
    profileSub: "Име и дата на раждане",
    profile: "Твоят профил", name: "Твоето име", nameHint: "Така те поздравяваме. Празно: потребителското ти име. Истинско име не е нужно.",
    interest: "Какво искаш да откриеш?", level: "Колко знаеш?",
    interests: { planets: "Планетите на Слънчевата система", exoplanets: "Екзопланети", stars: "Звезди и съзвездия", events: "Събития в небето" },
    levels: { beginner: "Начинаещ", advanced: "Напреднал", expert: "Експерт" },
    interestNote: "Интересът ти избира откритието на деня от следващото посещение.",
    save: "Запази", saved: "Запазено.", reset: "Нулирай профила", resetDone: "Профилът е нулиран.",
    privacy: "Всичко това остава в този браузър. С профил се запазва и там, за да е еднакво на всяко устройство.",
    privacyLink: "Бележка за поверителност",
    birthShort: "Остава само в този браузър.",
    birthLabel: "Дата на раждане (по желание)",
    birthWhy: "За да ти покаже страницата какво общо има Вселената с теб: твоята звезда, възрастта ти на Марс, колко пъти Земята те е пренесла около Слънцето.",
    birthPrivacy: "Остава само в този браузър и никога не се изпраща, дори с акаунт.",
    birthAskTitle: "Направи го лично",
    onboardTitle: "Добре дошъл, изследователю.",
    onboardText: "Вселената те чака. Кажи ни малко за себе си или пропусни: всичко може да се промени после в „Моята вселена“.",
    start: "Започни", skip: "Пропусни",
  },
};

// explorer: the log module (explorer.js). daily: the discovery of the day (daily.js). explore(name): fly to a place. describe(name): what the map
// knows of a place ({ kind: "solar" | "exo" | "star" | "sun", id, name, color, au, dist, temp, teff, planets }) or null. openSky(), openAtlas(),
// openZoneQuiz(), closePanel(): open the events, the zodiac, the zone quiz, close the profile panel.
export function initUniverse({ getLang, explorer, daily, journal, myStar, birthSky, flight, learn, discoveries, explore, diveTo, diveLeave, describe, openSky, openAtlas, openZoneQuiz, openPanel, closePanel, starsWithin }) {
  const t = () => UNIVERSE_TEXT[getLang()] ?? UNIVERSE_TEXT.en;
  const el = (tag, cls, content) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content != null) e.textContent = content;
    return e;
  };
  const button = (label, cls, onClick) => {
    const b = el("button", cls, label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  };
  const MS_DAY = 86400000;
  const goTo = (name) => {
    closePanel?.();
    explore(name);
  };

  // ---------------------------------------------------------------- the greeting of the start, over the map
  // one name for greetings and certificates: the one typed in the profile, otherwise the user name of the account
  let accountName = null;
  const calledAs = () => explorer.getProfile().name || accountName || undefined;
  function greetingText() {
    const p = explorer.getProfile();
    const last = explorer.getLast();
    if (!p.name && !last && !p.onboarded) return "";
    return t().back(calledAs());
  }
  function renderGreeting() {
    const target = document.getElementById("welcome-greeting");
    if (target) target.textContent = greetingText();
  }

  // ---------------------------------------------------------------- the first visit: a small card at the bottom, not in the way of the map
  const card = document.getElementById("onboarding");
  let draft = {};
  function showCard() {
    const tx = t();
    draft = {};
    const name = el("input");
    name.type = "text";
    name.maxLength = 24;
    name.placeholder = tx.name;
    name.setAttribute("aria-label", tx.name);
    name.autocomplete = "off";
    name.addEventListener("input", () => (draft.name = name.value));
    // the date of birth: optional, it makes every number of the page the visitor's own
    const birth = dateInput(tx.birthLabel);
    const finish = (skipped) => {
      if (!skipped && storeBirthDate(birth.value)) birthChanged();
      explorer.setProfile(skipped ? { skipped: true } : { ...draft, onboarded: true });
      track(skipped ? "onboarding-skip" : "onboarding-done");
      card.hidden = true;
      renderAll();
      if (pendingPath) openLearnPath(pendingPath); // a visitor who came by the link of a certificate: on to that path
    };
    card.replaceChildren(
      el("strong", "", tx.onboardTitle),
      name,
      el("small", "", tx.birthLabel),
      birth,
      el("p", "onboard-why", tx.birthShort),
      (() => {
        const row = el("div", "onboard-actions");
        row.append(button(tx.start, "account-main", () => finish(false)), button(tx.skip, "account-link", () => finish(true)));
        return row;
      })()
    );
    card.hidden = false;
  }
  function dateInput(label) {
    const input = el("input", "uni-date");
    input.type = "date";
    input.min = "1900-01-01";
    input.max = new Date().toISOString().slice(0, 10);
    input.setAttribute("aria-label", label);
    return input;
  }
  // the date was given: the star and the sky read it again
  function birthChanged() {
    myStar?.reload();
    birthSky?.reload();
    track("birth-date-given");
  }
  // A visitor who came by the link of a shared certificate (?learn=<path>) lands in that learning path, after the welcome card if it is up.
  let pendingPath = null;
  function openLearnPath(path) {
    if (!card.hidden) return void (pendingPath = path);
    pendingPath = null;
    if (!learn?.open(path)) return;
    area = "learn";
    openPanel?.();
    renderAll();
    track(`arrival-learn-${path}`);
  }
  // the link of a discovery (?d=<id>): My Universe opens in Explore, on that entry
  // the card of the missions in the dock: My Universe opens in the collection, at the missions
  // from a workshop: My Universe opens in Simulations, on mission control
  registerMission(() => {
    localStorage.setItem("sims-menu", "0");
    area = "sims";
    openPanel?.();
    renderAll();
    document.getElementById("profile-panel")?.scrollTo?.({ top: 0 });
  });
  function openCollection() {
    area = "collection";
    openPanel?.();
    renderAll();
    document.getElementById("uni-missions")?.scrollIntoView({ block: "start" });
  }
  function openDiscovery(id) {
    if (!discoveries?.open(id)) return;
    area = "explore";
    openPanel?.();
    renderAll();
  }
  // from the info of a place: My Universe opens in Learn, on the step that fits the place
  function openLearnStep(step) {
    if (!learn?.openStep(step)) return;
    area = "learn";
    openPanel?.();
    renderAll();
  }
  // after the slogan: only for a visitor who has neither been through it nor skipped it
  function maybeOnboard() {
    const p = explorer.getProfile();
    if (!p.onboarded && !p.skipped && card.hidden) showCard();
  }

  // ---------------------------------------------------------------- the dashboard in the profile panel
  // First what matters to the visitor (who, which level, what next), then their star, their age on the planets and the sky at their birth, then
  // the progress, the discoveries and the journal. One main action per part; explanations and changes sit in small folds (disclosure.js).
  function section(title, ...children) {
    const s = el("section", "uni-section");
    s.append(el("h3", "", title), ...children);
    return s;
  }
  function placeButtons(items) {
    const row = el("div", "uni-places");
    for (const { name } of items) {
      const b = button("", "uni-place uni-chip", () => goTo(name));
      const info = describe?.(name);
      if (info) b.append(info.kind === "star" || info.kind === "sun" ? starCanvas(info.teff, "uni-chip-pic", 20) : planetCanvas(info.kind === "solar" ? { name: info.id } : { temp: info.temp }, "uni-chip-pic", 20));
      b.append(info?.name ?? name);
      row.append(b);
    }
    return row;
  }
  // the head of a fold that is a part of its own (journal, profile, badges): a picture, a title and one line, like a row of the lists
  function foldHead(picture, title, sub, ...more) {
    const head = el("span", "uni-fold-head");
    const text = el("span", "uni-item-text");
    text.append(el("strong", "", title));
    if (sub) text.append(el("small", "", sub));
    head.append(picture, text, ...more);
    return head;
  }
  const fmt = (x, d = 1) => x.toLocaleString(getLang(), { maximumFractionDigits: d, minimumFractionDigits: d });
  // A round picture for a place (sharecard.js draws it): a planet of the Solar System from its NASA map, an exoplanet in a colour by its
  // temperature (cold blue to hot red, a schematic, the number is written next to it), a star as a glow in the colour of its temperature. The
  // plain colour stands in until the picture is drawn.
  const tempColor = (k) => (k == null ? "#8fa8d8" : k < 200 ? "#cfe3ff" : k < 330 ? "#4d8fe0" : k < 600 ? "#d9a066" : k < 1200 ? "#c8643a" : "#ff7a3d");
  function orb(info, size = "") {
    const cls = `uni-orb ${size}`.trim();
    const px = size === "small" ? 28 : 72;
    if (!info) {
      const o = el("i", cls);
      o.setAttribute("aria-hidden", "true");
      return o;
    }
    if (info.kind === "star" || info.kind === "sun") return starCanvas(info.teff, `${cls} star`, px);
    const o = planetCanvas(info.kind === "solar" ? { name: info.id } : { temp: info.temp }, cls, px);
    o.style.setProperty("--orb", info.kind === "solar" ? info.color : tempColor(info.temp));
    return o;
  }
  function icon(glyph) {
    const i = el("i", "uni-orb small icon", glyph);
    i.setAttribute("aria-hidden", "true");
    return i;
  }
  // one row of a list: the whole row is the button
  function item(picture, title, sub, go) {
    const b = el("button", "uni-item");
    b.type = "button";
    const text = el("span", "uni-item-text");
    text.append(el("strong", "", title));
    if (sub) text.append(el("small", "", sub));
    const arrow = el("span", "uni-arrow", "›");
    arrow.setAttribute("aria-hidden", "true");
    b.append(picture, text, arrow);
    b.addEventListener("click", go);
    return b;
  }

  // ---------------------------------------------------------------- the five areas
  // My Universe has six areas (Simulations since December 2026, sims.js): an overview (the greeting, a tile for each of the others, the profile, the settings and the account), Explore
  // (what to look at next), Learn (the learning paths and the quizzes), You in the cosmos (your star, your age on the planets, the sky at your
  // birth; later the topics about identity, perception and meaning) and the Collection (progress, badges and certificates, favourites,
  // journal; the certificates had an area of their own until November 2026). A row of tabs on top switches between them; the chosen area
  // stays for the rest of the visit.
  const AREAS = ["home", "explore", "learn", "sims", "self", "collection"];
  let area = "home";
  let barMode = false; // the bar of the draft (navdraft.js) switches the areas: no tabs, and "You" holds the collection, the profile and the settings
  function show(next) {
    // "certs": the certificates, in the collection
    const certs = next === "certs";
    if (next === "explore") discoveries?.toList(); // the tab shows the list of the discoveries, not one left open
    area = certs ? "collection" : next;
    track(`area-${next}`);
    renderAll();
    const panel = document.getElementById("profile-panel");
    if (certs) document.getElementById("uni-certs-section")?.scrollIntoView({ block: "start" });
    else panel?.scrollTo?.({ top: 0 });
  }
  // a line icon for each area (24 x 24, drawn in the colour of the text)
  const AREA_ICONS = {
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v9h12v-9"/><path d="M10 19v-5h4v5"/>',
    explore: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    learn: '<path d="m2.5 9 9.5-4.5L21.5 9 12 13.5z"/><path d="M6.5 11v4.5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3V11"/><path d="M21.5 9v5"/>',
    self: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/><path d="M19 3.5v3M17.5 5h3"/>',
    sims: '<path d="M12 2.5c3 2 4.5 5.5 4.5 9.5v4h-9v-4c0-4 1.5-7.5 4.5-9.5z"/><path d="M7.5 13.5 5 17h2.5M16.5 13.5 19 17h-2.5"/><path d="M10.5 19.5 12 22l1.5-2.5"/><circle cx="12" cy="9.5" r="1.6"/>',
    collection: '<path d="M12 3.5 14.5 9l6 .6-4.5 4 1.3 5.9L12 16.5l-5.3 3 1.3-5.9-4.5-4 6-.6z"/>',
    certs: '<circle cx="12" cy="9" r="5.5"/><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7"/>',
  };
  function tabs() {
    const tx = t();
    const row = el("div", "uni-tabs");
    row.setAttribute("role", "tablist");
    row.setAttribute("aria-label", tx.title);
    for (const a of AREAS) {
      const b = button("", "uni-tab", () => show(a));
      const i = el("span", "uni-tab-icon");
      i.setAttribute("aria-hidden", "true");
      i.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${AREA_ICONS[a]}</svg>`;
      b.append(i, el("span", "uni-tab-label", a === "self" ? tx.areas.selfShort : tx.areas[a])); // the tab is short, so that the six fit in one row
      b.setAttribute("aria-label", tx.areas[a]);
      b.dataset.area = a;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(a === area));
      row.append(b);
    }
    return row;
  }
  // the experience points at the top of the panel, next to the title
  function xpChip(tx) {
    const pr = explorer.progress();
    const chip = el("span", "uni-xp", `${pr.xp} XP`);
    chip.title = tx.levelLine(pr.level, pr.xp);
    return chip;
  }
  // a ring cut into parts, one part per path, each filled as far as that path is done (shares from 0 to 1)
  function segmentRing(shares, size) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("uni-ring");
    const part = 100 / shares.length;
    const gap = shares.length > 1 ? 3 : 0; // one part is a closed ring
    shares.forEach((share, i) => {
      for (const [cls, len] of [["track", part - gap], ["fill", (part - gap) * share]]) {
        if (len <= 0) continue;
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("cx", "50");
        c.setAttribute("cy", "50");
        c.setAttribute("r", "42");
        c.setAttribute("pathLength", "100");
        c.setAttribute("class", `${cls}${share >= 1 ? " full" : ""}`);
        c.setAttribute("stroke-dasharray", `${len} ${100 - len}`);
        c.setAttribute("stroke-dashoffset", String(-(i * part + gap / 2)));
        svg.append(c);
      }
    });
    return svg;
  }
  // a small certificate (paper and seal) for the tile and the area of the certificates
  function certificatePicture() {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 80;
    c.className = "uni-thumb";
    c.setAttribute("aria-hidden", "true");
    const g = c.getContext("2d");
    roundRect(g, 18, 8, 92, 62, 6);
    g.fillStyle = "#e9edf7";
    g.fill();
    g.strokeStyle = "rgba(110,128,170,0.65)";
    g.lineWidth = 3;
    for (const [y, end] of [[24, 96], [36, 96], [48, 70]]) {
      g.beginPath();
      g.moveTo(32, y);
      g.lineTo(end, y);
      g.stroke();
    }
    const seal = g.createRadialGradient(92, 58, 2, 94, 60, 15);
    seal.addColorStop(0, "#fff0c2");
    seal.addColorStop(1, "#c8902e");
    g.fillStyle = seal;
    g.beginPath();
    g.arc(94, 60, 14, 0, Math.PI * 2);
    g.fill();
    return c;
  }

  // the greeting, the level and the way to the next one
  function heroPart(tx, p, last) {
    const pr = explorer.progress();
    const hero = el("div", "uni-hero");
    const ring = el("span", "uni-hero-ring");
    ring.setAttribute("role", "progressbar");
    ring.setAttribute("aria-valuemin", "0");
    ring.setAttribute("aria-valuemax", "100");
    ring.setAttribute("aria-valuenow", String(Math.round(pr.share * 100)));
    ring.setAttribute("aria-label", pr.toNext);
    ring.append(segmentRing([Math.max(0.02, Math.min(1, pr.share))], 84), el("b", "", String(pr.level)));
    const text = el("div", "uni-hero-text");
    const level = el("div", "uni-level");
    level.append(el("span", "uni-badge", tx.levelLine(pr.level, pr.xp)));
    text.append(el("strong", "uni-hello", last || accountName ? tx.heroBack(calledAs()) : tx.hello(calledAs())), level, el("small", "hint", pr.toNext));
    hero.append(ring, text);
    return hero;
  }

  // what is stored, with the link to the privacy notice
  function privacyPart(tx) {
    const privacy = el("p", "hint uni-privacy", `${tx.privacy} `);
    const link = el("a", "", tx.privacyLink);
    link.href = "legal.html#datenschutz";
    link.target = "_blank";
    link.rel = "noopener";
    privacy.append(link);
    return privacy;
  }

  // the profile (name, interest, level), folded; in the overview, next to the settings and the account
  function profilePart(tx, p) {
    const name = el("input");
    name.type = "text";
    name.maxLength = 24;
    name.value = p.name ?? "";
    name.autocomplete = "off";
    const nameField = el("label", "account-field");
    nameField.append(el("span", "", tx.name), name, el("small", "", tx.nameHint));
    // the date of birth, also here (it was only in the overview and in You in the cosmos): it stays in this browser, see birthsky.js
    let storedBirth = "";
    try {
      storedBirth = localStorage.getItem(BIRTH_KEY) ?? "";
    } catch {
      // not readable
    }
    const birth = dateInput(tx.birthLabel);
    birth.value = storedBirth;
    const birthField = el("label", "account-field");
    birthField.append(el("span", "", tx.birthLabel), birth, el("small", "", tx.birthPrivacy));
    // the hour and the place of birth, for the ascendant (birthsky.js)
    const timePlace = birthSky?.profileFields?.() ?? null;
    const message = el("p", "account-ok", savedMessage);
    savedMessage = "";
    const actions = el("div", "uni-actions");
    actions.append(
      button(tx.save, "uni-primary", () => {
        if (timePlace && !timePlace.save()) return; // an hour without a place, or the other way round: that field is in focus
        explorer.setProfile({ name: name.value, interest: undefined, level: undefined, onboarded: true }); // the two questions are gone
        if (birth.value !== storedBirth) {
          if (birth.value && storeBirthDate(birth.value)) birthChanged();
          else if (!birth.value) (myStar?.forget(), birthSky?.forget(), birthChanged()); // emptied: the date is forgotten
        }
        savedMessage = tx.saved;
        renderAll();
      }),
      button(tx.reset, "uni-link", () => {
        explorer.resetProfile();
        renderAll();
      })
    );
    const avatar = el("span", "uni-orb small icon uni-avatar", (p.name ?? "").slice(0, 1).toUpperCase() || "✦");
    avatar.setAttribute("aria-hidden", "true");
    const profileSub = p.name ?? tx.profileSub;
    return disclosure(
      "profile",
      foldHead(avatar, tx.profile, profileSub),
      [nameField, birthField, ...(timePlace?.nodes ?? []), actions, message],
      "uni-fold rich uni-profile"
    );
  }
  function homeArea(tx, p, last) {
    const tiles = el("div", "uni-tiles");
    // progress: { text, done, all } for a bar under the text (Explore and Learn)
    const tile = (key, picture, sub, progress = null) => {
      const b = el("button", `uni-tile tile-${key}`);
      b.type = "button";
      const text = el("span", "uni-tile-text");
      text.append(el("strong", "", tx.areas[key]), el("small", "", sub));
      if (progress?.all) {
        const bar = el("span", "mission-bar uni-tile-bar");
        const fill = el("span", "mission-fill");
        fill.style.width = `${(progress.done / progress.all) * 100}%`;
        bar.append(fill);
        text.append(bar, el("small", "uni-tile-count", progress.text));
      }
      b.append(picture, text);
      b.addEventListener("click", () => show(key));
      return b;
    };
    const mine = myStar?.current();
    const found = discoveries?.progress(() => renderAll()) ?? { done: 0, all: 0 };
    const learned = (learn?.paths() ?? []).reduce((sum, x) => ({ done: sum.done + x.done, all: sum.all + x.all }), { done: 0, all: 0 });
    const explorePr = { ...found, text: tx.barExplore(found.done, found.all) };
    const learnPr = { ...learned, text: tx.barLearn(learned.done, learned.all) };
    tiles.append(
      tile("explore", dockPicture("dock-daily") ?? icon("✦"), tx.tileSub.explore, explorePr),
      tile("learn", dockPicture("dock-games") ?? icon("✦"), tx.tileSub.learn, learnPr),
      tile("sims", icon("🚀"), tx.tileSub.sims),
      tile("self", starCanvas(null, "uni-tile-star", 56), mine ? tx.yourStar(mine.name) : tx.tileSub.self),
      tile("collection", medalCanvas("collector", "uni-tile-medal", 48), tx.tileSub.collection)
    );
    const parts = [heroPart(tx, p, last)];
    // no date of birth yet: a small card to give it, so that the numbers of the page become the visitor's own
    if (!storedBirthDate()) {
      const ask = el("div", "uni-birth-ask");
      const input = dateInput(tx.birthLabel);
      const row = el("div", "uni-actions");
      row.append(
        input,
        button(tx.save, "uni-primary", () => {
          if (!storeBirthDate(input.value)) return input.focus();
          birthChanged();
          renderAll();
        })
      );
      ask.append(el("strong", "", tx.birthAskTitle), el("p", "", tx.birthWhy), row, el("p", "hint", tx.birthPrivacy));
      parts.push(ask);
    }
    parts.push(tiles, profilePart(tx, p), privacyPart(tx)); // the settings and the account (index.html, auth.js) follow below
    return parts;
  }

  function exploreArea(tx, last) {
    // the library of discoveries (discoveries.js): its list first, or one entry alone
    const own = discoveries?.area(() => renderAll());
    if (own && !own.overview) return own.nodes;
    // the sky events at the very bottom, under the discoveries
    const events = el("div", "uni-quick-grid");
    events.append(quickCard(tx, "sky", dockPicture("dock-sky") ?? icon("☄︎"), tx.qSky, tx.qSkySub, !seenToday("sky"), () => openSky?.()));
    const pr = discoveries?.progress(() => renderAll());
    const bar = pr?.all ? [progressBar(tx.barExplore(pr.done, pr.all), pr.done, pr.all)] : [];
    return [...bar, ...(own ? [section(discoveries.title(), ...own.nodes)] : []), section(tx.qSky, events)];
  }
  // The quick actions as cards with the picture of their dock card. A card not opened today is lit up with "New today" (the discovery of the
  // day counts as opened when its panel was opened from anywhere, see daily.js). What was opened is kept in this browser only ("quick-seen").
  const readStored = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  const seenToday = (id) => readStored("quick-seen")?.[id] === dayNumber();
  function quickCard(tx, id, picture, title, sub, fresh, go) {
    const b = el("button", `uni-quick${fresh ? " fresh" : ""}`);
    b.type = "button";
    const text = el("span", "uni-quick-text");
    if (fresh) text.append(el("small", "uni-quick-new", tx.quickNew));
    text.append(el("strong", "", title), el("span", "", sub));
    b.append(picture, text);
    b.addEventListener("click", () => {
      try {
        localStorage.setItem("quick-seen", JSON.stringify({ ...readStored("quick-seen"), [id]: dayNumber() }));
      } catch {
        // not remembered: the card stays lit
      }
      track(`quick-${id}`);
      closePanel?.();
      go();
    });
    return b;
  }

  // a bar of how far the visitor is, at the top of Explore and of Learn
  function progressBar(text, done, all) {
    const box = el("div", "uni-progress");
    const bar = el("div", "mission-bar");
    const fill = el("div", "mission-fill");
    fill.style.width = `${all ? (done / all) * 100 : 0}%`;
    bar.append(fill);
    box.append(el("small", "", text), bar);
    return box;
  }
  function learnArea(tx) {
    // the learning paths (learn.js): the path with its steps, or one step, or the final test
    const own = learn?.area(() => renderAll());
    if (own && !own.overview) return own.nodes;
    const paths = own ? section(tx.paths, ...own.nodes) : section(tx.paths, el("p", "hint", tx.learnSoon));
    // all the steps of all the paths (learn.progress() counts only the path that is open)
    const all = (learn?.paths() ?? []).reduce((sum, p) => ({ done: sum.done + p.done, all: sum.all + p.all }), { done: 0, all: 0 });
    if (own) return [progressBar(tx.barLearn(all.done, all.all), all.done, all.all), foundationsCard(tx), paths, practiceSection(tx)];
    return [paths, practiceSection(tx)];
  }
  // the four foundation paths as one ring: a part per path, filled by its steps and its final test
  function foundationsCard(tx) {
    const four = learn.paths().filter((p) => FOUNDATION_PATHS.includes(p.id));
    const passed = four.filter((p) => p.passed);
    const all = four.length > 0 && passed.length === four.length;
    const next = four.find((p) => !p.passed);
    const card = el("button", `uni-found${all ? " done" : ""}`);
    card.type = "button";
    const ring = el("span", "uni-found-ring");
    ring.append(segmentRing(four.map((p) => (p.passed ? 1 : p.done / (p.all + 1))), 92), el("b", "", `${passed.length}/${four.length}`));
    const text = el("span", "uni-found-text");
    const avg = four.length ? Math.round(four.reduce((s, p) => s + p.best, 0) / four.length) : 0;
    text.append(
      el("small", "", tx.areas.certs),
      el("strong", "", tx.certFoundTitle),
      el("span", "", all ? tx.certFoundPassed(avg, null) : tx.certFoundMissing(passed.length, four.length)),
      el("span", "uni-found-go", `${all ? tx.areas.certs : next.title} ›`)
    );
    card.append(ring, text);
    card.addEventListener("click", () => (all ? show("certs") : (learn.open(next.id), renderAll())));
    return card;
  }
  function practiceSection(tx) {
    const practice = el("div", "uni-list");
    practice.append(wide(item(dockPicture("dock-games") ?? icon("✦"), tx.qZodiac, tx.qZodiacSub, () => (closePanel?.(), openAtlas?.()))));
    if (openZoneQuiz) practice.append(wide(item(dockPicture("dock-near") ?? icon("◎"), tx.qZone, tx.qZoneSub, () => (closePanel?.(), openZoneQuiz()))));
    if (daily) practice.append(wide(item(dockPicture("dock-daily") ?? icon("?"), tx.qDaily, tx.qDailySub, () => (closePanel?.(), daily.open()))));
    return section(tx.practice, practice);
  }

  function selfArea(tx) {
    const parts = [el("p", "uni-area-intro", tx.selfIntro)];
    // your star and your age on the planets (mystar.js); the sky at your birth and the ascendant (birthsky.js)
    parts.push(...aboutYou({ lang: getLang(), myStar, birthSky, onChange: () => renderAll(), onBirth: birthChanged }));
    if (storedBirthDate()) {
      if (myStar) parts.push(...myStar.sections(closePanel));
      if (birthSky) parts.push(...birthSky.sections(closePanel));
    }
    // weight, jump and walk on other worlds (youworlds.js); a tap on a world flies there
    const fly = (id) => (closePanel?.(), explore(id));
    parts.push(worldsSection({ lang: getLang(), nameOf: (id) => (id === "Moon" ? ({ de: "Mond", ja: "月", bg: "Луна" })[getLang()] ?? "Moon" : describe(id)?.name ?? id), fly, starsWithin }));
    parts.push(el("p", "hint uni-soon", tx.selfSoon));
    return parts;
  }

  function collectionArea(tx, p, state) {
    const parts = [];
    // the progress: a few numbers, the missions and the badges
    const grid = el("div", "uni-stats");
    for (const [value, label] of [
      [state.total.planets?.length ?? 0, tx.statPlanets],
      [state.favourites.length, tx.statFavourites],
      [state.total.missions ?? 0, tx.statMissions],
      [state.badges.length, tx.statBadges],
    ]) {
      const cell = el("div", "uni-stat");
      cell.append(el("b", "", String(value)), el("span", "", label));
      grid.append(cell);
    }
    // the missions of today and of this week, right here (explorer.js; they had a window of their own until November 2026)
    const missions = explorer.missionsEl();
    missions.id = "uni-missions";
    // the badges as medals (explorer.js draws them), folded under a row of small medals
    const badges = explorer.badges();
    const badgeFold = disclosure("badges", foldHead(icon("★"), badges.title, badges.line, explorer.medalStrip()), [badges.el], "uni-fold rich");
    parts.push(section(tx.progress, grid, missions, badgeFold));
    // the certificates, beside the badges (learn.js)
    const certs = certsArea(tx)[0];
    certs.id = "uni-certs-section";
    parts.push(certs);

    // favourites and places seen lately
    const seen = state.history.slice(0, 4);
    const faves = state.favourites.slice(0, 4);
    const disc = [];
    if (faves.length) disc.push(el("small", "", tx.favourites), placeButtons(faves));
    if (seen.length) disc.push(el("small", "", tx.recent), placeButtons(seen));
    if (!disc.length) disc.push(el("p", "hint", tx.emptyDiscoveries));
    parts.push(section(tx.discoveries, ...disc));

    // the journal: notes, collections, export and delete (journal.js), folded
    if (journal) {
      const { notes, collections } = journal.counts();
      parts.push(disclosure("journal", foldHead(icon("✎"), journal.title(), tx.journalSub(notes, collections)), [journal.section(closePanel, { heading: false })], "uni-fold rich"));
    }

    return parts;
  }

  // The certificates: one per learning path (learn.js), earned by passing its final test. A passed one shows the certificate itself and can
  // be shared as a picture; one not passed yet is a pale preview with what is still missing. The date is the day of its badge.
  function certificateData(tx, p) {
    const badge = explorer.getState().badges?.find((b) => b.id === (p.badge ?? `${p.id}-scholar`));
    const date = badge?.t ? new Date(badge.t).toLocaleDateString(getLang(), { day: "numeric", month: "long", year: "numeric" }) : null;
    return {
      name: calledAs() || tx.certNoName,
      title: p.title,
      goal: p.goal,
      score: p.best,
      date,
      passed: p.passed,
      labels: {
        heading: tx.certHeading,
        confirms: tx.certConfirms,
        completed: p.found ? tx.certFoundCompleted : tx.certCompleted,
        scoreLine: p.found ? tx.certFoundScore : tx.certScoreLine,
        privateLine: tx.certPrivate,
      },
    };
  }
  // The ways to share a certificate. The picture goes through the share sheet (or into a file); the others share the link, which leads
  // straight into the learning path (?learn=<path>), so that every share invites others to try it. Only the title of the path and the link
  // go to the other service, never the name of the visitor (that is on the picture alone, which the visitor sends where they like).
  function shareMenu(tx, p, d) {
    const link = `https://${SITE}/?ref=share-certificate&learn=${p.found ? "solar" : p.id}`; // the four start with the first path
    const message = (p.found ? tx.certFoundMessage : tx.certMessage)(p.title);
    const q = encodeURIComponent;
    const menu = el("div", "uni-share");
    menu.hidden = true;
    const picture = (save) =>
      sharePicture({ kind: "certificate", title: tx.certHeading, text: message, backdrop: 0.3, link, save, draw: (g) => drawCertificate(g, 80, 220, 920, d) });
    const canShareFiles = !!navigator.canShare;
    if (canShareFiles) menu.append(button(tx.certSharePicture, "uni-share-item", () => picture(false)));
    menu.append(button(tx.certSavePicture, "uni-share-item", () => picture(true)));
    const badge = explorer.getState().badges?.find((b) => b.id === (p.badge ?? `${p.id}-scholar`));
    const when = badge?.t ? new Date(badge.t) : new Date();
    const out = [
      ["linkedin-profile", tx.certLinkedInProfile, `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${q(p.title)}&organizationName=${q("Space Explorer")}&issueYear=${when.getFullYear()}&issueMonth=${when.getMonth() + 1}&certUrl=${q(link)}`],
      ["linkedin-post", tx.certLinkedInPost, `https://www.linkedin.com/sharing/share-offsite/?url=${q(link)}`],
      ["x", "X", `https://twitter.com/intent/tweet?text=${q(message)}&url=${q(link)}`],
      ["facebook", "Facebook", `https://www.facebook.com/sharer/sharer.php?u=${q(link)}`],
      ["whatsapp", "WhatsApp", `https://wa.me/?text=${q(`${message} ${link}`)}`],
      ["mail", tx.certMail, `mailto:?subject=${q(tx.certHeading)}&body=${q(`${message}\n${link}`)}`],
    ];
    for (const [id, label, href] of out) {
      const a = el("a", "uni-share-item", label);
      a.href = href;
      if (id !== "mail") {
        a.target = "_blank";
        a.rel = "noopener";
      }
      a.addEventListener("click", () => track(`cert-share-${id}`));
      menu.append(a);
    }
    const copied = el("span", "hint", "");
    copied.setAttribute("role", "status");
    menu.append(
      button(tx.certCopy, "uni-share-item", async () => {
        try {
          await navigator.clipboard.writeText(link);
          copied.textContent = tx.certCopied;
          track("cert-share-copy");
        } catch {
          copied.textContent = link; // no clipboard: the link to copy by hand
        }
      }),
      copied,
      el("p", "hint", tx.certLinkHint)
    );
    return menu;
  }
  const FOUNDATION_PATHS = ["solar", "alpha", "exo", "hab"]; // the certificate of the four (and its badge in explorer.js)
  function certsArea(tx) {
    const paths = learn?.paths() ?? [];
    const intro = el("div", "uni-cert-empty");
    const text = el("div", "");
    const any = paths.some((p) => p.passed);
    text.append(el("strong", "", any ? tx.areas.certs : tx.certNone), el("p", "", any ? tx.certSome : tx.certIntro), el("p", "hint", tx.certRule));
    intro.append(certificatePicture(), text);
    const list = el("div", "uni-certs");
    // first the certificate of the four foundation paths: passed when all four are, with the average of their final tests
    const four = paths.filter((p) => FOUNDATION_PATHS.includes(p.id));
    const passedFour = four.filter((p) => p.passed);
    const found = {
      id: "foundations",
      found: true,
      badge: "foundations",
      title: tx.certFoundTitle,
      goal: tx.certFoundGoal,
      done: passedFour.length,
      all: four.length,
      passed: four.length > 0 && passedFour.length === four.length,
      best: four.length ? Math.round(four.reduce((s, p) => s + p.best, 0) / four.length) : 0,
      next: four.find((p) => !p.passed)?.id,
    };
    for (const p of [found, ...paths]) {
      const d = certificateData(tx, p);
      const card = el("div", `uni-cert${p.passed ? "" : " locked"}${p.found ? " main" : ""}`);
      const c = document.createElement("canvas");
      c.width = 230;
      c.height = 240;
      c.className = "uni-cert-paper";
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", `${tx.certHeading}: ${p.title}`);
      drawCertificate(c.getContext("2d"), 0, 0, 230, d);
      const info = el("div", "uni-cert-text");
      const line = p.found ? (p.passed ? tx.certFoundPassed(p.best, d.date) : tx.certFoundMissing(p.done, p.all)) : p.passed ? tx.certPassed(p.best, d.date) : tx.certMissing(p.done, p.all);
      info.append(el("strong", "", p.title), el("small", "", line));
      const row = el("div", "uni-actions");
      if (p.passed) {
        const menu = shareMenu(tx, p, d);
        const toggle = button(`${tx.certShareMenu} ▾`, "uni-primary", () => {
          menu.hidden = !menu.hidden;
          toggle.setAttribute("aria-expanded", String(!menu.hidden));
        });
        toggle.setAttribute("aria-expanded", "false");
        row.append(toggle);
        info.append(row, menu);
      } else {
        const target = p.found ? p.next : p.id;
        row.append(button(p.found ? tx.certFoundOpen : tx.certOpen, "uni-link", () => (learn.open(target), show("learn"))));
        info.append(row);
      }
      card.append(c, info);
      list.append(card);
    }
    return [section(tx.areas.certs, intro, list)];
  }

  function renderDashboard(container) {
    const tx = t();
    const p = explorer.getProfile();
    const state = explorer.getState();
    const last = explorer.getLast();
    const content =
      area === "explore" ? exploreArea(tx, last)
      : area === "learn" ? learnArea(tx)
      : area === "sims" ? simsArea({ lang: getLang(), explorer, el, button, rerender: () => renderAll(), paths: learn?.paths() ?? [], openPath: (id) => openLearnPath(id), diveTo: diveTo ? (name, rate) => (closePanel?.(), diveTo(name, rate)) : null, diveLeave, reopen: () => ((area = "sims"), openPanel?.()) })
      : area === "self" ? (barMode ? [...selfArea(tx), ...collectionArea(tx, p, state), profilePart(tx, p), privacyPart(tx)] : selfArea(tx))
      : area === "collection" ? collectionArea(tx, p, state)
      : homeArea(tx, p, last);
    const panel = el("div", "uni-area");
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-label", tx.areas[area]);
    panel.append(...content);
    container.replaceChildren(xpChip(tx), ...(barMode ? [] : [tabs()]), panel);
    // the account (auth.js) belongs to the collection; the stylesheet shows it there, or while it is in the middle of a sign-in
    document.getElementById("profile-panel")?.setAttribute("data-area", barMode && area === "self" ? "home" : area);
  }
  const wide = (b) => (b.classList.add("wide"), b);
  let savedMessage = "";

  // what the button at the top says: the name, or "My Universe"
  const buttonLabel = () => explorer.getProfile().name ?? t().title;
  const setAccountName = (name) => (accountName = name || null);
  let container = null;
  function render(target = container) {
    container = target;
    renderGreeting();
    if (container) renderDashboard(container);
  }
  // after a change of the profile: the panel, the greeting and the button at the top are drawn again (auth.js does it when it is connected)
  function renderAll() {
    if (onChange) onChange();
    else render();
  }
  let onChange = null;
  // the bar of the draft (navdraft.js): My Universe opens in this area
  function openArea(id) {
    area = id;
    openPanel?.();
    renderAll();
    document.getElementById("profile-panel")?.scrollTo?.({ top: 0 });
  }
  return { openArea, setBarMode: (on) => ((barMode = on), renderAll()), area: () => area, render, setAccountName, calledAs, buttonLabel, maybeOnboard, openLearnPath, openLearnStep, openDiscovery, openCollection, title: () => t().title, setOnChange: (fn) => (onChange = fn) };
}
