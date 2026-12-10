#!/usr/bin/env python3
"""Erzeugt die statischen HTML-Seiten aus den Inhalten in seiten/.

Aufruf:  python3 werkzeuge/bauen.py
Jede Datei seiten/<slug>.html enthält nur den Inhalt (ohne Kopf und Fuss);
Navigation, Kopf und Kapitelwechsel werden hier ergänzt. Die Ausgabe liegt
im Wurzelverzeichnis (<slug>.html, index.html) und wird von GitHub Pages
direkt ausgeliefert.
"""
from pathlib import Path
import html

WURZEL = Path(__file__).resolve().parent.parent
SEITEN = WURZEL / "seiten"

KAPITEL = [
    ("einfuehrung", 1, "Einführung", "Grössen, Einheiten und Dimensionsanalyse"),
    ("kinematik", 2, "Kinematik", "Bahn, Geschwindigkeit und Beschleunigung"),
    ("dynamik", 3, "Dynamik", "Newtonsche Axiome und beschleunigte Bezugssysteme"),
    ("erhaltungsgroessen", 4, "Erhaltungsgrössen", "Energie, Impuls, Drehimpuls und Keplerbahnen"),
    ("starre-koerper", 5, "Starre Körper", "Trägheitsmoment und Rollbewegung"),
    ("schwingungen", 6, "Schwingungen", "gedämpft, erzwungen und gekoppelt"),
    ("thermodynamik", 7, "Thermodynamik", "kinetische Gastheorie und Zustandsänderungen"),
]

KATEX = "assets/katex"  # KaTeX 0.16.11, lokal (MIT-Lizenz)

LOGO = """<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".35"/>
<ellipse cx="16" cy="16" rx="13" ry="6.5" fill="none" stroke="var(--ort)" stroke-width="1.8" transform="rotate(-25 16 16)"/>
<circle cx="16" cy="16" r="3" fill="#f2b632"/><circle cx="27.2" cy="11" r="2.4" fill="var(--ort)"/></svg>"""


def kopf(titel: str, beschreibung: str, aktiv: str | None) -> str:
    nav = "\n".join(
        f'<a href="{slug}.html"{" aria-current=\"page\"" if slug == aktiv else ""}>{nr}&nbsp;{name}</a>'
        for slug, nr, name, _ in KAPITEL
    )
    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(titel)}</title>
<meta name="description" content="{html.escape(beschreibung)}">
<meta name="theme-color" content="#1c5496">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{KATEX}/katex.min.css">
<link rel="stylesheet" href="assets/style.css">
<script defer src="{KATEX}/katex.min.js"></script>
<script defer src="{KATEX}/auto-render.min.js"></script>
<script type="module" src="assets/main.js"></script>
</head>
<body>
<header class="kopf"><div class="kopf-innen">
<a class="marke" href="index.html">{LOGO}<span>Physik I interaktiv</span></a>
<button class="menue-knopf" type="button" aria-expanded="false" aria-controls="kapitelnav">Kapitel</button>
<nav class="kapitelnav" id="kapitelnav" aria-label="Kapitel">
{nav}
</nav>
</div></header>
<main>
"""


FUSS = """</main>
<footer><div class="innen">
<p>Physik I interaktiv: Simulationen zur Vorlesung Physik I (Klassische Mechanik und Thermodynamik).
Inoffizielles Lernangebot von Studierenden, kein offizielles Material der Vorlesung oder der Hochschule.
Alle Simulationen rechnen live im Browser; der Quelltext ist <a href="https://github.com/physik1/physik1.github.io">öffentlich</a>.</p>
</div></footer>
</body>
</html>
"""


def kapitelseite(i: int) -> str:
    slug, nr, name, untertitel = KAPITEL[i]
    inhalt = (SEITEN / f"{slug}.html").read_text(encoding="utf-8")
    teile = [kopf(f"{nr} {name} · Physik I interaktiv", f"Kapitel {nr}: {name}, {untertitel}. Interaktive Simulationen.", slug)]
    teile.append(f'<section class="held"><p class="ueberzeile">Kapitel {nr}</p><h1>{name}</h1>\n')
    teile.append(inhalt)
    wechsel = ['<nav class="kapitelwechsel" aria-label="Kapitelwechsel">']
    if i > 0:
        s, n, t, _ = KAPITEL[i - 1]
        wechsel.append(f'<a href="{s}.html"><small>← Kapitel {n}</small>{t}</a>')
    if i < len(KAPITEL) - 1:
        s, n, t, _ = KAPITEL[i + 1]
        wechsel.append(f'<a href="{s}.html"><small>Kapitel {n} →</small>{t}</a>')
    wechsel.append("</nav>")
    teile.append("\n".join(wechsel))
    teile.append(FUSS)
    return "".join(teile)


def startseite() -> str:
    inhalt = (SEITEN / "index.html").read_text(encoding="utf-8")
    return kopf("Physik I interaktiv: Mechanik und Thermodynamik in Simulationen",
                "Interaktive Simulationen zur Vorlesung Physik I: Kinematik, Dynamik, Erhaltungssätze, starre Körper, Schwingungen und Thermodynamik.",
                None) + inhalt + FUSS


def main() -> None:
    (WURZEL / "index.html").write_text(startseite(), encoding="utf-8")
    for i, (slug, *_rest) in enumerate(KAPITEL):
        (WURZEL / f"{slug}.html").write_text(kapitelseite(i), encoding="utf-8")
    print("Seiten erzeugt:", 1 + len(KAPITEL))


if __name__ == "__main__":
    main()
