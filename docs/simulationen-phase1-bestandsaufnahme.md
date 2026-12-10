# Simulationen, Phase 1: Bestandsaufnahme

Stand 11.12.2026. Grundlage: [simulationen-konzept.md](simulationen-konzept.md). In dieser Phase wurde nichts am Code geändert.

## 1. Technik heute

- **Aufbau:** three.js als ES-Module in `web/`, kein Build-Schritt, GitHub Pages. 59 JS-Dateien, zusammen etwa 48.700 Zeilen.
- **Größte Dateien:** `main.js` mit 17.700 Zeilen (3D-Karte, Reiseplaner, Exponate) und `learn.js` mit 8.900 Zeilen (Lernpfade, Texte in 4 Sprachen).
- **Mobil:** `IS_MOBILE` in main.js. Schwere Ebenen wie Gaia tief sind auf dem Handy aus.
- **Sprachen:** en und de voll übersetzt. ja und bg fallen bei den neuen Spielen auf Englisch zurück.
- **Tests:** `node --test tests/*.test.mjs`, 227 Tests, nur reine Funktionen ohne Browser.

## 2. Was es schon gibt und wiederverwendet werden kann

| Baustein | Wo | Nutzen für Simulationen |
|---|---|---|
| 2D-Bühne für Spiele: `stage`, `disc`, `label`, `part`, `chips`, `truthGame` | alphaplay.js | Zeichenfläche mit Animation, Knöpfe, Quiz. Trägt alle 2D-Simulationen. |
| Ratespiel mit Regler | guess.js | Für "erst schätzen, dann testen" |
| Lazy Loading pro Modul | `PLAY` in learn.js | Jede Simulation als eigene Datei, die erst beim Öffnen geladen wird. Die Startseite wird nicht schwerer. |
| 31 Exponate in 3D (`view:`) | `EXHIBITS` in main.js | Zum Beispiel sunend, dart, europaclipper, paleblue, trappist. Bisher ist das, was die Lernpfade "Simulieren" nennen, ein Flug zu diesen Bildern. |
| Bahnrechnung (Kepler-Gleichung, JPL-Elemente) | `solveKepler` in main.js | Grundlage für Orbits, Satelliten und Planetensysteme |
| Reiseplaner mit echten Abständen | travel.js, trips.js | Grundlage für interstellare Reisen und Transportwege |
| Echte Daten | data/: stars.json (NASA, 4.819 Sterne), orbits.json, gaia_*.bin, events.json, constellations.json | Exoplaneten-Jagd, Sternlabor, Planetensysteme |
| Rechenbausteine aus den Pfaden | habplay.js (`zoneOf`), starplay.js (`luminosity`, `classOf`), compactplay.js (`escapeKmS`, `horizonKm`), youworlds.js (`GRAVITY`) | Für Physik in Sternlabor, Schwarzen Löchern und Rover/Mars |
| Logbuch des Entdeckers | explorer.js (localStorage "explorer") | XP, Abzeichen, Missionen, Lernfortschritt |
| Konto (optional) | auth.js und Supabase, Tabelle `explorer_state` (ein JSON pro Person, höchstens 200 KB) | Gespeicherte Projekte geräteübergreifend |
| Zusammenführen zweier Geräte | state-merge.js ("behalte alles, was eine Seite hat") | Muss für Projekte erweitert werden |

## 3. Was fehlt

1. **Kein Bereich "Simulationen".** "Mein Universum" hat heute fünf Bereiche: Übersicht, Entdecken, Lernen, Du im Kosmos und Sammlung. Das Konzept spricht von vier Bereichen. Ein fünfter Reiter oder eine Kachel wäre nötig.
2. **Kein Speicher für Konstruktionen.** Das Logbuch kennt Zähler, Listen und Abzeichen, aber keine Projekte mit Versionen.
3. **Keine Bau-Oberfläche und keine Physik-Engine.** Es gibt keine Bauteil-Bibliothek, kein Drag and Drop und keine allgemeine Physik. Die vorhandene Rechnung ist eigene Mathematik, das passt aber zum Stil des Projekts.

## 4. Risiken

| Risiko | Was tun |
|---|---|
| main.js ist schon sehr groß | Simulationen nie in main.js, nur als eigene Module wie bei den Lernpfaden |
| 200 KB Grenze pro Konto | Projekte klein halten (nur Bauteile und Zahlen, keine Bilder), höchstens etwa 20 Projekte pro Simulation |
| Merge von Projekten auf zwei Geräten | Jedes Projekt mit Zeitstempel; bei Konflikt das neuere behalten und das ältere als Version aufheben |
| Wissenschaftliche Korrektheit (öffentliche Seite) | Jede Zahl mit Quelle (NASA, ESA, JPL). Vereinfachungen und Zukunftstechnik sichtbar kennzeichnen |
| Handy | Bauen per Antippen statt Ziehen, 2D zuerst |
| Umfang | Nur eine Simulation, wie es das Konzept auch sagt |

## 5. Empfehlung für die erste Simulation

**Rocket Engineer in 2D**, nicht Mars Rover.

- **Die Physik ist klein, echt und prüfbar.** Die Raketengleichung (Tsiolkowski: Δv = Isp · g₀ · ln(m₀/m₁)) entscheidet allein, ob eine Stufenfolge die nötige Geschwindigkeit erreicht. Das ist genau der Lernmoment aus dem Konzept ("zu schwer, erreicht den Orbit nicht"), und er lässt sich mit node-Tests absichern.
- **Die Bausteine sind da:** `stage` für die Startanimation, `guessGame` für "erst schätzen", das Logbuch für den Fortschritt.
- **Der Rover bräuchte mehr Neues:** Gelände, Steuerung und Energiemodelle für viele Bauteile, dazu am besten 3D. Das ist mehr Arbeit und mehr Stellen, an denen Zahlen geprüft werden müssen.
- **Der spätere Weg:** Satellite Designer baut direkt darauf auf (Nutzlast im Orbit, Kepler-Bahnen aus main.js).

Bauteile sollten echte, belegte Werte haben (Schub, Isp, Masse), zum Beispiel von NASA-Seiten zu bekannten Triebwerken. Wo ein Wert fehlt, bleibt das Bauteil weg.

## 6. Vorschlag für Phase 2: nur das Nötige

- `web/sims.js`: Liste der Simulationen als Daten (id, Titel, Kategorie, Lernziele, verknüpfte Lernpfade, Status "verfügbar" oder "geplant").
- Projekte im Logbuch: `explorer.sims[id] = { projects: [{ id, name, parts, results, updated }] }`, dazu die Merge-Regel in state-merge.js mit Tests.
- Eine Kachel "Simulationen" in Mein Universum, zuerst mit einer verfügbaren und den übrigen als "geplant".
- Danach Phase 3 und 4: Rocket Engineer als eigenes Modul `web/rocketsim.js`.
