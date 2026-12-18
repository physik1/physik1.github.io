# Physik I

Interaktive Begleitseite zur Vorlesung Physik I (Klassische Mechanik und Thermodynamik): **https://physik1.github.io**

Inoffizielles Lernangebot von Studierenden. Jede Simulation integriert die Bewegungsgleichungen live im Browser (Runge-Kutta 4. Ordnung bzw. symplektischer Leapfrog beim Keplerproblem) und vergleicht Messwerte mit den analytischen Ergebnissen.

## Inhalt

- Kapitel 1–7 und «Mathematische Werkzeuge» mit Text, Abbildungen, Simulationen, «Genauer erklärt»-Overlays, Verständnisfragen und Übungen
- Formelsammlung mit Suche und Kapitelfilter
- Skript als PDF, im Viewer (`skript.html`) und als Kapitel-PDFs, automatisch aktuell
- Rückmeldung mit Markieren der Fehlerstelle (Website und Skript), Forum (Schreiben mit ETH-Login), freiwilliges Konto für den Lernfortschritt

## Aufbau

```
seiten/                 Inhalte: <kapitel>.html, index.html und Kurzformate
                        (kernideen/, genauer/, uebungen/, zusammenfassung/, formeln.txt)
werkzeuge/bauen.py      erzeugt alle Seiten im Wurzelverzeichnis
werkzeuge/uebungen.py   setzt die Übungen ein
werkzeuge/rueckmeldung-worker.js  Cloudflare Worker (Rückmeldung, Konto, Forum, Verwaltung)
assets/style.css        Gestaltung (hell/dunkel, mobil)
assets/main.js, sim.js  Seitenlogik, Bausteine der Simulationen
assets/sims/<name>.js   eine Simulation pro Datei, eingebunden mit <div class="sim" data-sim="<name>">
assets/abb/kN.js        gezeichnete Abbildungen je Kapitel
assets/katex/, pdfjs/   KaTeX 0.16.11, PDF.js 4.10 (lokal)
skript/                 Skript-PDFs, vom Skript-Repository automatisch aktualisiert
.github/workflows/      Worker-Deploy, Notfallzugang
```

Nach Änderungen in `seiten/` oder `werkzeuge/bauen.py`: `python3 werkzeuge/bauen.py`. Lokal ansehen mit `python3 -m http.server` im Wurzelverzeichnis. Ausführliche Arbeitsregeln (Inhalt, Gestaltung, Formate, Abläufe) stehen in [CLAUDE.md](CLAUDE.md) (für andere KI-Agenten: [AGENTS.md](AGENTS.md)).

Farbcode: Ort blau, Geschwindigkeit grün, Beschleunigung orange, Kraft rot, Drehgrössen violett.

## Lizenz

© 2026 Prof. Dr. Daniela Rupp und Mitwirkende.

| Teil | Lizenz |
|---|---|
| **Inhalte:** Texte der Seiten (`seiten/`, erzeugte `*.html`), Übungen, Formelsammlung, Zusammenfassungen, Abbildungen, Skript-PDFs (`skript/`) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de) – Volltext in [LICENSE](LICENSE) |
| **Quellcode:** JavaScript, CSS, Simulationen, Abbildungsfunktionen (`assets/*.js`, `assets/sims/`, `assets/abb/`), Werkzeuge und Worker (`werkzeuge/`), Workflows (`.github/`) | [MIT](LICENSE-CODE) |

Nicht darunter fallen die eingebundenen Fremdkomponenten mit eigener Lizenz:
KaTeX (`assets/katex/LICENSE`, MIT), die Schriften Inter und Source Serif 4
(`assets/fonts/LICENSE-*`, SIL Open Font License) sowie Beiträge im Forum.

