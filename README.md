# Physik I

Interaktive Simulationen zur Vorlesung Physik I (Klassische Mechanik und Thermodynamik): **https://physik1.github.io**

Inoffizielles Lernangebot von Studierenden. Jede Simulation integriert die Bewegungsgleichungen live im Browser (Runge-Kutta 4. Ordnung bzw. symplektischer Leapfrog beim Keplerproblem) und vergleicht Messwerte mit den analytischen Ergebnissen.

## Aufbau

```
seiten/<kapitel>.html   Inhalt der Kapitelseiten (ohne Kopf und Fuss)
werkzeuge/bauen.py      erzeugt index.html und <kapitel>.html im Wurzelverzeichnis
assets/style.css        Gestaltung (hell/dunkel, mobil)
assets/sim.js           gemeinsame Bausteine: Leinwand, Regler, Diagramme, rk4, Schleife
assets/sims/<name>.js   eine Simulation pro Datei, eingebunden mit <div class="sim" data-sim="<name>">
assets/katex/           KaTeX 0.16.11 (MIT-Lizenz) für die Formeln
```

Nach Änderungen in `seiten/` oder `werkzeuge/bauen.py`: `python3 werkzeuge/bauen.py`. Lokal ansehen mit `python3 -m http.server` im Wurzelverzeichnis.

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

