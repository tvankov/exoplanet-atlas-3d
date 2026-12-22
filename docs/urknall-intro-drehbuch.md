# Urknall-Intro: Drehbuch (Entwurf zum Freigeben)

Ziel: Das erste, was jemand auf der Seite sieht. Ein kurzer 3D-Film, der staunen lässt und in Akt 2 (Galaxien) übergeht.
Länge: etwa 38 Sekunden, jederzeit überspringbar ("Überspringen"), beim Wiederkommen nur noch auf Wunsch ("Intro nochmal ansehen").

## Grundsätze

- Die Zeiten sind echt (NASA, ESA, Planck-Messungen). Was künstlerisch frei ist (Farben, Größen, Bewegung), steht in der Bildzeile unten.
- Wenig Text. Ein Satz pro Szene, nie zwei. Der Film erklärt nicht, er lässt erleben. Die Erklärung steht im Lernpfad "Urknall".
- Auf dem Handy: begrenzte Partikelzahl, kein Bloom, ein Pixelverhältnis von 1. Der Handy-Test (`tools/phone-check.mjs`) bekommt den Film als Szene.
- Unten eine Zeitachse, die mitläuft (logarithmisch), mit der Epoche: "10⁻³² s", "3 Minuten", "380.000 Jahre", "200 Mio. Jahre", "13,8 Mrd. Jahre".

## Die Szenen

| Nr | Zeit im Film | Epoche (echt) | Bild | Text (Entwurf) |
|---|---|---|---|---|
| 1 | 0 bis 4 s | Der Anfang | Schwarz. Ein einziger Punkt, er pulsiert einmal, wird zum weißen Blitz. Tiefer Ton setzt ein. | "Vor 13,8 Milliarden Jahren war alles in einem Punkt." |
| 2 | 4 bis 10 s | Inflation, 10⁻³⁶ bis 10⁻³² s | Der Blitz bläht sich in Sekundenbruchteilen auf, ein glühendes Meer ohne Sterne füllt das Bild. Zeitachse rast durch die Zehnerpotenzen. | "In einem winzigen Bruchteil einer Sekunde wuchs der Raum um ein Vielfaches." |
| 3 | 10 bis 16 s | Das heiße Plasma, bis etwa 3 Minuten | Kamera fliegt durch glühende Partikel, Weiß zu Gelb zu Orange. Funken verbinden sich zu Kernen. | "Es war heißer als im Innern jeder Sonne. Die ersten Atomkerne entstanden." |
| 4 | 16 bis 23 s | 380.000 Jahre: das Licht wird frei | Der Nebel reißt auf, ein einziger Flash, dann rast das Licht nach außen und wird leiser. Kurze Stille. | "Nach 380.000 Jahren wurde das Universum durchsichtig. Dieses Licht sehen wir noch heute." |
| 5 | 23 bis 28 s | Die dunkle Zeit, bis etwa 100 bis 200 Mio. Jahre | Alles wird dunkel. Man ahnt feine Fäden aus Gas, die sich langsam verdichten. | "Dann wurde es dunkel. Die Schwerkraft sammelte das Gas." |
| 6 | 28 bis 34 s | Die ersten Sterne | Punkte zünden einer nach dem anderen, blau und gleißend, immer schneller. Der Akkord setzt ein. | "Dann zündeten die ersten Sterne." |
| 7 | 34 bis 38 s | Heute, 13,8 Mrd. Jahre | Kamera zieht zurück, die Sterne ordnen sich zu Fäden und Galaxien, das kosmische Netz. Überblendung in Akt 2. Eingeblendet: "Weiter zu den Galaxien". | "Und aus ihnen wurde alles, was du siehst." |

## Was wissenschaftlich frei dargestellt ist (steht in der Bildzeile)

- Die Farben der heißen Phasen (das Plasma hätte weißlich ausgesehen, nicht bunt) sind eine künstlerische Wahl.
- Das Universum war nicht ein "Punkt in einem Raum": Es gab kein Außen. Der Film zeigt es als Blitz. Die Bildzeile sagt dazu: "Eine Darstellung, kein Foto."
- Die Dauer der dunklen Zeit ist verkürzt gezeigt.

## Technik (nach deiner Freigabe)

- Eine Datei `web/bigbangfilm.js`, im gleichen Muster wie die anderen Szenen (Start, Überspringen, Aufräumen, Eintrag im Speicher-Log).
- Partikel auf der Grafikkarte (ein `THREE.Points`-Objekt, wenige tausend Punkte auf dem Handy, mehr am Computer), ein Zeitplan mit Schlüsselbildern statt vieler Einzelanimationen.
- Ton über die vorhandene Musik-Schicht (`music.js`), dreistufig: Rauschen, tiefer Ton, Akkord. Stumm, wenn der Ton aus ist.
- Aufnahme in `tools/phone-check.mjs` mit denselben Grenzwerten.

## Offene Fragen an dich

1. Länge: passen 38 Sekunden, oder lieber noch kürzer (etwa 30 Sekunden, ohne die dunkle Zeit)?
2. Soll die Stimme vorlesen (die Seite hat Vorlesen), oder reicht Text mit Ton?
3. Beim Wiederkommen: das Intro immer zeigen, oder nur beim ersten Besuch?
