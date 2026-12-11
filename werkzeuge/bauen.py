#!/usr/bin/env python3
"""Erzeugt die statischen HTML-Seiten aus den Inhalten in seiten/.

Aufruf:  python3 werkzeuge/bauen.py

seiten/<slug>.html enthält nur den Inhalt eines Kapitels. Die Abschnitte sind
<h2 id="..."><span class="nr">6.1</span>Titel</h2>; daraus entstehen die
Kapitelübersicht (an der Stelle des Kommentars <!--UEBERSICHT-->) und das
seitliche Inhaltsverzeichnis. Kopf, Fuss und Kapitelwechsel ergänzt dieses
Skript. Die Ausgabe liegt im Wurzelverzeichnis und wird von GitHub Pages
direkt ausgeliefert.
"""
from pathlib import Path
import html
import re

WURZEL = Path(__file__).resolve().parent.parent
SEITEN = WURZEL / "seiten"

KAPITEL = [
    ("einfuehrung", 1, "Einführung", "Was Physik misst und wie man ihre Gleichungen prüft: Grössen, Einheiten, Dimensionen und der Aufbau der Mechanik."),
    ("kinematik", 2, "Kinematik", "Die Beschreibung von Bewegungen: Ort, Geschwindigkeit und Beschleunigung als Vektoren, Würfe, Kreisbewegungen."),
    ("dynamik", 3, "Dynamik", "Warum sich Körper bewegen: die Newtonschen Axiome, Kräfte, Reibung, beschleunigte Bezugssysteme und Gravitation."),
    ("erhaltungsgroessen", 4, "Erhaltungsgrössen", "Energie, Impuls und Drehimpuls, Stösse, Raketen und das Zweikörperproblem mit den Keplerschen Gesetzen."),
    ("starre-koerper", 5, "Starre Körper", "Schwerpunkt, Gleichgewicht, Trägheitsmoment, Drehimpuls, Kreisel und rollende Körper."),
    ("schwingungen", 6, "Schwingungen", "Der harmonische Oszillator mit Dämpfung und Antrieb, Resonanz, Überlagerung und gekoppelte Schwingungen."),
    ("thermodynamik", 7, "Thermodynamik", "Temperatur und Wärme, das ideale Gas, kinetische Gastheorie, der erste Hauptsatz und Kreisprozesse."),
]

KATEX = "assets/katex"  # KaTeX 0.16.11, lokal (MIT-Lizenz)

H2 = re.compile(r'<h2 id="([^"]+)"><span class="nr">([^<]*)</span>(.*?)</h2>', re.S)


def kopf(titel: str, beschreibung: str, aktiv: str | None) -> str:
    nav = "\n".join(
        f'<a href="{slug}.html"{" aria-current=\"page\"" if slug == aktiv else ""}><span class="nr">{nr}</span>{name}</a>'
        for slug, nr, name, _ in KAPITEL
    )
    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(titel)}</title>
<meta name="description" content="{html.escape(beschreibung)}">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/source-serif-4-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{KATEX}/katex.min.css">
<link rel="stylesheet" href="assets/style.css">
<script defer src="{KATEX}/katex.min.js"></script>
<script defer src="{KATEX}/auto-render.min.js"></script>
<script type="module" src="assets/main.js"></script>
</head>
<body>
<header class="kopf"><div class="kopf-innen">
<a class="marke" href="index.html">Physik I</a>
<button class="menue-knopf" type="button" aria-expanded="false" aria-controls="kapitelnav">Kapitel</button>
<nav class="kapitelnav" id="kapitelnav" aria-label="Kapitel">
{nav}
</nav>
</div><div class="lesebalken" aria-hidden="true"></div></header>
"""


FUSS = """<footer><div class="innen">
<p>Physik I. Klassische Mechanik und Thermodynamik als Kurs mit Simulationen.
Inoffizielles Lernangebot von Studierenden, kein offizielles Material einer Vorlesung oder Hochschule.</p>
<p>Lernfortschritt und Antworten werden nur in diesem Browser gespeichert.</p>
</div></footer>
</body>
</html>
"""


def abschnitte(inhalt: str):
    return [(i, nr, re.sub(r"<[^>]+>", "", t).strip()) for i, nr, t in H2.findall(inhalt)]


def kapitelseite(i: int) -> str:
    slug, nr, name, beschreibung = KAPITEL[i]
    inhalt = (SEITEN / f"{slug}.html").read_text(encoding="utf-8")
    teile = abschnitte(inhalt)
    uebersicht = '<ol class="uebersicht">\n' + "\n".join(
        f'<li data-ziel="{a}"><a href="#{a}"><span class="nr">{n}</span><span class="t">{html.escape(t)}</span><span class="haken">✓</span></a></li>'
        for a, n, t in teile) + "\n</ol>"
    leiste = '<nav class="seitenleiste" aria-label="Abschnitte"><div class="titel">Kapitel ' + str(nr) + '</div><ol>\n' + "\n".join(
        f'<li data-ziel="{a}"><a href="#{a}"><span class="nr">{n}</span><span>{html.escape(t)}</span><span class="haken">✓</span></a></li>'
        for a, n, t in teile) + "\n</ol></nav>"
    if "<!--UEBERSICHT-->" in inhalt:
        inhalt = inhalt.replace("<!--UEBERSICHT-->", uebersicht)
    else:
        inhalt = uebersicht + inhalt
    wechsel = ['<nav class="kapitelwechsel" aria-label="Kapitelwechsel">']
    if i > 0:
        s, n, t, _ = KAPITEL[i - 1]
        wechsel.append(f'<a href="{s}.html"><small>Kapitel {n}</small>{t}</a>')
    if i < len(KAPITEL) - 1:
        s, n, t, _ = KAPITEL[i + 1]
        wechsel.append(f'<a class="weiter" href="{s}.html"><small>Kapitel {n}</small>{t}</a>')
    wechsel.append("</nav>")
    return (kopf(f"{nr} {name} · Physik I", beschreibung, slug)
            + leiste
            + f'<main class="raster">\n<div class="titelblock"><p class="ueberzeile">Kapitel {nr}</p><h1>{name}</h1></div>\n'
            + inhalt + "\n" + "\n".join(wechsel) + "\n</main>\n" + FUSS)


def startseite() -> str:
    eintraege = []
    for slug, nr, name, beschreibung in KAPITEL:
        datei = SEITEN / f"{slug}.html"
        inhalt = datei.read_text(encoding="utf-8") if datei.exists() else ""
        teile = abschnitte(inhalt)
        fragen = re.findall(r'<div class="(?:mc(?![^"]*vorhersage)[^"]*|zahl)" data-id="([^"]+)"', inhalt)
        liste = " · ".join(f"{n} {html.escape(t)}" for _, n, t in teile)
        eintraege.append(
            f'<li><span class="knr">{nr}</span><div><h3><a href="{slug}.html">{name}</a></h3>'
            f'<p>{html.escape(beschreibung)}</p><div class="abschnitte">{liste}</div>'
            f'<div class="stand" data-kapitel-fragen="{" ".join(fragen)}"></div></div></li>')
    inhalt = (SEITEN / "index.html").read_text(encoding="utf-8")
    inhalt = inhalt.replace("<!--INHALT-->", '<ol class="inhalt">\n' + "\n".join(eintraege) + "\n</ol>")
    return (kopf("Physik I: Klassische Mechanik und Thermodynamik",
                 "Ein Kurs zur klassischen Mechanik und Thermodynamik mit Herleitungen, Simulationen und Kontrollfragen.",
                 None)
            + '<main class="raster">\n' + inhalt + "\n</main>\n" + FUSS)


def main() -> None:
    (WURZEL / "index.html").write_text(startseite(), encoding="utf-8")
    for i, (slug, *_r) in enumerate(KAPITEL):
        (WURZEL / f"{slug}.html").write_text(kapitelseite(i), encoding="utf-8")
    print("Seiten erzeugt:", 1 + len(KAPITEL))


if __name__ == "__main__":
    main()
