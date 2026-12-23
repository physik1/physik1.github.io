# Arbeitsanweisungen für Claude

Diese Datei gilt für jede Claude-Sitzung in diesem Repository. Sie beschreibt
die Begleitseite **https://physik1.github.io** zur ETH-Vorlesung *Physik I –
Klassische Mechanik und Thermodynamik* (Prof. Dr. Daniela Rupp). Das Skript
liegt im separaten Repository `physik1/Physik-Skript-HS26-Mitschrift`; dessen
`CLAUDE.md` regelt Inhalt, Notation und Didaktik. Für diese Seite gelten
dieselben fachlichen Regeln, ergänzt durch das Folgende.

## Was die Seite ist

Interaktive Begleitseite zur Vorlesung: Kapitel 1–7 plus «Mathematische
Werkzeuge» als Webseiten mit Text, gezeichneten Abbildungen, Simulationen,
«Genauer erklärt»-Overlays, Verständnisfragen und Übungen (Zahl- und
Auswahleingabe, Fortschritt), dazu Formelsammlung, Skript (PDF, Viewer,
Kapitel-PDFs), Forum, Rückmeldeformulare, freiwilliges Konto und eine
Verwaltungsseite. Statisch (GitHub Pages aus `main`, Wurzelverzeichnis); alles
Dynamische läuft über einen Cloudflare Worker.

## Arbeitsablauf

1. **Vor jeder Änderung pullen** (`git fetch origin main && git merge
   --no-edit origin/main`). Der Skript-Workflow committet bei jedem Skript-Build
   selbst in den Ordner `skript/`; andere Sitzungen pushen parallel.
2. Inhalte in `seiten/` bzw. den DSL-Dateien bearbeiten, nie die erzeugten
   `*.html` im Wurzelverzeichnis. Danach `python3 werkzeuge/bauen.py`
   ausführen und die erzeugten Dateien mitcommitten.
3. Lokal prüfen: `python3 -m http.server` im Wurzelverzeichnis. Bei 1440,
   1920 und 2560 px Breite sowie auf Handybreite ansehen (Screenshots), auch
   im Dunkelmodus. Nach Änderungen an JS-Modulen die Syntax prüfen (Kopie als
   `.mjs`, `node --check`).
4. **Direkt auf `main` pushen**, ohne Pull Request, sofern die Auftraggeberin
   oder der Auftraggeber nichts anderes sagt. Abgelehnter Push: erneut holen,
   mergen, pushen; nie force-pushen.
5. Commit-Autor ist das GitHub-Konto der Person, die den Auftrag gibt
   (Noreply-Adresse). Commit-Nachrichten auf Deutsch und beschreibend, ohne
   angehängte `Co-Authored-By`- oder Sitzungszeilen.
6. Wird im Skript neuer Stoff ergänzt, hier die passenden Abschnitte,
   Übungen, Zusammenfassung, Formelsammlung und gegebenenfalls «Das
   Wichtigste» nachführen.

## Inhaltliche Regeln

- Deutsch, Schweizer Rechtschreibung (kein ß). Notation und Farbcode wie im
  Skript (Ort blau, Geschwindigkeit grün, Beschleunigung orange, Kraft rot,
  Drehgrössen violett; Thermodynamik: Isotherme blau, Isochore grün, Isobare
  orange, Adiabate rot). Symbole u. a. `δ`, `ξ = δ/ω_0`, `η = Ω/ω_0`, `D`,
  `ν`, `ΔU = ΔQ + ΔW`.
- Den gesamten Vorlesungsstoff eigenständig formulieren, prüfungstauglich und
  auf ETH-Niveau. Keine Skizzen, Folien, Mitschriften, Übungsserien oder die
  offizielle Formelsammlung übernehmen oder hochladen; Übungen mit eigenen
  Zahlen und ohne Herkunftshinweis.
- **Semesterneutral** (kein «HS26» auf der Seite), kein Hinweis auf
  «offiziell»; der Hinweis «studentische Ausarbeitung» mit Aufruf zur
  Fehlermeldung steht auf Startseite, Skript-Karte und in der Fusszeile.
  Keine Personennamen von Mitwirkenden.
- Erklärungen formal: Prinzipien, Struktur der Gleichungen, Grenzfälle,
  Grössenordnungen. **Keine Alltagsanalogien.** Herleitungen Schritt für
  Schritt abgesetzt; jedes Beispiel mit Abbildung.
- Texte sachlich: Überschriften sind Fachbegriffe («Skript», «Kapitel»,
  «Grundgleichungen»), keine Slogans, Werbefloskeln oder rhetorischen Fragen.
- Infoboxen am Rand (`.merke`, `.gueltig`, `.randnotiz`) gern zahlreich,
  aber nur mit echtem Mehrwert und am zugehörigen Absatz.

## Gestaltung

- Heller, ruhiger Lernplattform-Stil: Schrift Inter, helle Karten (Radius
  12–16 px), Akzentfarbe `#3451d1`. Dunkle «KI-Look»-Köpfe und nüchterner
  Serifen-Skriptsatz wurden bewusst verworfen. Ruhige Animationen
  (Scroll-Einblenden, Abbildungsaufbau, `<dialog>`-Overlays), immer mit
  Rücksicht auf «Bewegung reduzieren».
- Layout: Inhaltsverzeichnis als Schublade links (standardmässig zu),
  Text und Randspalte als zentrierter Block. Breiten ab 1400/1680/1900/2300 px:
  Text 720/800/860/920, Rand 360/420/460/520; darunter Infoboxen im Textfluss.
- Übersichten konsequent überall: «In diesem Kapitel» im Kapitelkopf (alle
  Breiten), «In dieser Formelsammlung» nach Kapiteln. Neue Seiten erhalten
  dieselbe Art Übersicht.
- Startseite bewusst lang: Kopf mit Keplerbahn, Kennzahlen, Schaufenster,
  Kapitelreihe mit Leitabbildung, Lernweg, Simulationsgalerie, Gleichungen,
  Skript, Hinweis, Fusszeile.
- Simulationen standardmässig in Zeitlupe (0,5×), Wahl 0,25×/0,5×/1×;
  Startseiten-Szenen langsam (×0,4).

## Aufbau

```
seiten/<kapitel>.html          Inhalt der Kapitelseiten (ohne Kopf und Fuss)
seiten/index.html              Inhalt der Startseite
seiten/kernideen/kN.txt        «Das Wichtigste» je Kapitel (Overlays)
seiten/genauer/kN.txt          «Genauer erklärt»-Overlays
seiten/uebungen/kN.txt         Übungen (werkzeuge/uebungen.py)
seiten/zusammenfassung/<slug>.txt  Zusammenfassung am Kapitelende
seiten/formeln.txt             Formelsammlung (formelsammlung.html)
werkzeuge/bauen.py             Generator: Kopf, Fuss, Dialoge, Nummerierung,
                               Startseite, Formelsammlung, Forum, Skript-Viewer,
                               Verwaltung, sitemap.xml, robots.txt
werkzeuge/uebungen.py          setzt die Übungen an <!--UEBUNGEN--> ein
werkzeuge/rueckmeldung-worker.js  Cloudflare Worker (alles Dynamische)
werkzeuge/wrangler.toml        Konfiguration des Workers (D1-Bindung DB)
assets/style.css               Gestaltung (hell/dunkel, mobil)
assets/main.js                 Navigation, Overlays, Fragen, Übungen, Rückmeldung
assets/sim.js                  Bausteine der Simulationen (Leinwand, Regler,
                               Diagramme, rk4, Schleife)
assets/sims/<name>.js          eine Simulation pro Datei
assets/abb/kN.js, _z.js        gezeichnete Abbildungen je Kapitel, Hilfen
assets/embleme.js              Animationen der Kapitelköpfe
assets/markieren.js            Fehlerstellen markieren (Website)
assets/skript.js, pdfjs/       Skript-Viewer skript.html (PDF.js 4.10)
assets/konto.js                Anmeldung (ETH-Login, Google), Fortschritt
assets/einstellungen.js        Einstellungen (Design, Schrift, Bewegung, Tempo,
                               Statistik)
assets/forum.js                Forum
assets/verwaltung.js           Verwaltungsseite
assets/sperre.js               Sichtbarkeit von Bereichen
assets/statistik.js            cookielose Nutzungsereignisse
assets/fragen.json             Fragenindex (von bauen.py erzeugt)
assets/katex/, fonts/          KaTeX 0.16.11, Schriften (lokal)
skript/                        vom Skript-Workflow geschrieben: PDF, PDFs von
                               Inhaltsverzeichnis, Kapiteln und Anhängen,
                               Titelseitenbild, stand.json, gliederung.json
.github/workflows/worker.yml   lädt den Worker bei Änderungen hoch
.github/workflows/notfall.yml  Notfallzugang zur Verwaltung
```

`KAPITEL`, `LEITBILD`, `GALERIE`, `EMBLEM` in `bauen.py` steuern Kapitelliste,
Leitabbildungen und Galerie. Das Kapitel «Mathematische Werkzeuge» hat intern
die Nummer `"M"` (Dateien `kM.*`), wird aber ohne «M.»-Präfix angezeigt.
`bauen.py` hängt Versionshashes an CSS/JS an (Cache).

## Formate (DSL)

- **Übungen** (`seiten/uebungen/kN.txt`): `=== Titel`, `ziel:`, optional
  `abb:`, Aufgabentext, je Teil `--- Frage`, `tipp:`, `zahl: Wert | Einheit |
  Toleranz` oder `wahl:` (richtige Option mit `*`, Hinweis nach `||`),
  `loesung:` mit Zeilen `Schritt | Inhalt`. **Neue Aufgaben immer ans Ende
  der Datei**: die IDs hängen an der Reihenfolge, sonst geht der gespeicherte
  Fortschritt der Nutzer verloren.
- **Genauer erklärt** (`seiten/genauer/kN.txt`): `=== Überschrift des
  Abschnitts | Titel | Art`, danach HTML; wird am Ende des Abschnitts
  eingefügt.
- **Das Wichtigste** (`seiten/kernideen/kN.txt`): `=== hell | Kategorie |
  Aussage | kX/abbildung Verhältnis` oder `=== dunkel | Kategorie | Aussage |
  LaTeX`, danach der Overlay-Text.
- **Zusammenfassung** (`seiten/zusammenfassung/<slug>.txt`): `=== Thema`,
  Zeilen `$ LaTeX ;; Erläuterung` oder `- Text`.
- **Formelsammlung** (`seiten/formeln.txt`): Gruppenkopf `## Titel | Kapitel
  | slug#id | kN/abb Verhältnis`, `> Einleitung`, Zeilen `Name ;; LaTeX ;;
  Bemerkung ;; Schreibweise der offiziellen Formelsammlung`; `*` vor dem
  Namen = Kernformel; eingerückte Zusatzzeilen `bedeutung`, `gilt`,
  `einheit`, `grenz`, `folgt`, `herleitung` (Schritte mit `||`), `rechner`;
  Verweise `[[Text|Name]]`.
- **Abbildungen**: `<figure class="abb rand|breit|im" data-abb="kN/name"
  data-verh="h/w">` ruft die Funktion `name(c, w, h)` in `assets/abb/kN.js`
  auf. Die Beschriftungsfunktion `f()` kennt nur `_` und `^` (Unicode statt
  `\`-Befehle, mehrbuchstabige Indizes mit Klammern: `T_{h}`). Schmale
  Abbildungen mit langen Texten nicht in die Randspalte.
- **Simulationen**: `<div class="sim" data-sim="name">` lädt
  `assets/sims/name.js`. Integration live (RK4, beim Keplerproblem
  symplektisch), Messwerte mit der analytischen Lösung vergleichen, jede
  Simulation im Text erklären.
- **KaTeX-Fallen**: kein `\,'` und kein `\,^\circ` (stattdessen
  `^{\,\prime}`, `\,{}^\circ`).

## Rückmeldung, Konto, Forum, Verwaltung

- **Worker** `rueckmeldung` (Cloudflare, `https://rueckmeldung.physik1.workers.dev`,
  Datenbank D1 «physik1»): Rückmeldungen → GitHub-Issues (Website hier,
  Skript im Skript-Repository, Label `rückmeldung`), Statistik, Konto und
  Fortschritt, Einstellungen, Forum, Sichtbarkeit, Verwaltung. Das Schema
  der Tabellen entsteht automatisch.
- **Deploy**: automatisch per `.github/workflows/worker.yml`, sobald
  `werkzeuge/rueckmeldung-worker.js` oder `wrangler.toml` auf `main` geändert
  wird (Repo-Secret `CLOUDFLARE_API_TOKEN`). Secrets und Variablen des Workers
  bleiben im Cloudflare-Dashboard (`keep_vars`). Keine Schlüssel oder Tokens
  ins Repository.
- **Fehlerstellen markieren**: Textauswahl → «Fehler melden», oder
  Markiermodus über die Rückmeldeknöpfe; bis zu 8 Stellen pro Meldung. Im
  Skript-Viewer `skript.html` Text wählen oder einen Rahmen ziehen (Bildausschnitt
  wird im Issue eingebettet), Seite und Kapitel aus den PDF-Lesezeichen.
  Ausserhalb des Viewers öffnet «Rückmeldung zum Skript» zuerst das Formular;
  nach der Wahl von Kapitel/Unterkapitel öffnet «Stelle im Skript markieren»
  `skript.html#markieren&abschnitt=3.2` genau dort (Entwurf bleibt erhalten).
- **Konto** (freiwillig): ETH-Login (SWITCH edu-ID) als Hauptweg, Google als
  «Andere Anmeldung». Speichert Fortschritt und Einstellungen. Datenschutz:
  `datenschutz.html`.
- **Forum** (`forum.html`): Lesen öffentlich, **Schreiben nur mit ETH-Login**
  (Admins auch mit Google). «Themen» legen Admins an, «Diskussionen» eröffnen
  alle; Antworten verschachtelt. Benutzernamen automatisch oder selbst gewählt
  (Regeln gegen Titel, Admin-Namen, Personennamen), einmalige Freischaltung,
  Wortfilter und Meldungen.
- **Verwaltung** (`verwaltung.html`, nicht indexiert): Statistik, Issues,
  Admins (Einladung per Link), Forum,
  **Sichtbarkeit** (Bereiche für Besucher ausblenden, optional nur mit
  ETH-Login; Admins sehen alles). Ausblenden ist kein Zugriffsschutz.
- Den Meta-Tag `GOOGLE_VERIFIZIERUNG` in `bauen.py` nicht entfernen
  (Bestätigung in der Google Search Console).

## Versionsverlauf und Rückgängigmachen

- Jede Änderung ist ein Commit auf `main`. Bei Pull Requests fasst die
  Squash-Übernahme alles zu **einem** Commit mit dem Titel des Pull Requests
  zusammen. Titel und Commit-Nachrichten deshalb auf Deutsch und so, dass
  man später versteht, was geändert wurde.
- Verlauf ansehen: auf GitHub «Commits» (Startseite des Repositorys) oder
  der Verlauf einer einzelnen Datei («History»). Jeder frühere Stand der Seite lässt sich dort
  ansehen.
- Eine Änderung zurücknehmen:
  - im übernommenen Pull Request auf **«Revert»** klicken: GitHub erstellt
    einen Pull Request, der die Änderung rückgängig macht; er wird wie jeder
    andere automatisch übernommen;
  - oder dem KI-Agenten auftragen, z. B. «Nimm die Änderung ‹…› vom 18.12.
    zurück». Der Agent sucht den Commit und verwendet `git revert <commit>`
    (neuer Commit, der Verlauf bleibt erhalten), nie `git reset` oder
    force-push.
- Nichts wird endgültig gelöscht: Jeder frühere Stand bleibt im Verlauf
  abrufbar.

## Pull Requests und automatische Übernahme

- Werkzeuge, die nur Pull Requests erstellen (z. B. Codex/ChatGPT), oder
  Sitzungen, die nicht direkt pushen dürfen, öffnen einen Pull Request gegen
  `main`. Der Workflow `.github/workflows/automerge.yml` übernimmt jeden
  Pull Request aus einem Branch dieses Repositorys automatisch, sobald der
  Build gelingt (Squash, Branch wird gelöscht), und stösst danach Release
  (Pages, gegebenenfalls Worker) an. Das gilt unabhängig vom Werkzeug (Codex, Claude
  oder von Hand).
- Schlägt der Build fehl, bleibt der Pull Request offen; der Fehler steht
  unter «Checks». Mit dem Label `nicht-mergen` bleibt ein Pull Request
  bewusst offen (z. B. zum Durchsehen).
- Pull Requests aus Forks werden nie automatisch übernommen.

## Lizenz

Inhalte (Texte, Übungen, Formelsammlung, Abbildungen, Skript-PDFs) CC BY-NC-SA
4.0 (`LICENSE`), Quellcode MIT (`LICENSE-CODE`); Rechteinhaberin «Prof. Dr.
Daniela Rupp und Mitwirkende». Ausgenommen: KaTeX, Schriften (OFL),
Forumsbeiträge. Hinweis in der Fusszeile (`bauen.py`, Klasse `fuss-lizenz`)
und im README; bei einem Wechsel alle Stellen in beiden Repositories
gemeinsam ändern.

## Grenzen von Cloud-Sitzungen

- Repository-Einstellungen, Secrets und Cloudflare-Dashboard ändert eine
  Person mit den nötigen Rechten selbst. Workflows lassen sich per API
  starten, wenn die Sitzung das darf.
- Die Sandbox erreicht physik1.github.io und den Worker oft nicht; deshalb
  lokal testen und nach dem Push auf die Pages-Aktualisierung (wenige
  Minuten) achten.
