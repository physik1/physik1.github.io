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
import sys
sys.path.insert(0, str(Path(__file__).parent))
import uebungen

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

EMBLEM = {"einfuehrung": "groessen", "kinematik": "wurf", "dynamik": "kanone", "erhaltungsgroessen": "kepler",
          "starre-koerper": "rad", "schwingungen": "schwingung", "thermodynamik": "kreisprozess"}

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
<link rel="stylesheet" href="{KATEX}/katex.min.css">
<link rel="stylesheet" href="assets/style.css">
<script defer src="{KATEX}/katex.min.js"></script>
<script defer src="{KATEX}/auto-render.min.js"></script>
<script type="module" src="assets/main.js"></script>
</head>
<body>
<header class="kopf"><div class="kopf-innen">
<a class="marke" href="index.html" aria-label="Physik I, Startseite"><svg class="signet" viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="16" rx="13" ry="7" transform="rotate(-25 16 16)" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="25.93" cy="11.37" r="2.6" fill="currentColor"/><path d="M9.19 11.92 L15.25 7.50" stroke="var(--akzent,#1a66d9)" stroke-width="1.9" stroke-linecap="round"/><path d="M18.08 5.44 L15.31 10.30 L12.60 6.58 Z" fill="var(--akzent,#1a66d9)"/><circle cx="9.19" cy="11.92" r="3.1" fill="var(--akzent,#1a66d9)" stroke="#fff" stroke-width="1.4"/></svg><span class="marke-wort">Physik I</span></a>
<button class="menue-knopf" type="button" aria-expanded="false" aria-controls="kapitelnav">Kapitel</button>
<nav class="kapitelnav" id="kapitelnav" aria-label="Kapitel">
{nav}
</nav>
</div></header>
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


def genauer(inhalt: str, nr: str) -> str:
    """Fügt «Genauer erklärt»-Overlays aus seiten/genauer/kN.txt am Ende des genannten Abschnitts ein."""
    quelle = SEITEN / "genauer" / f"k{int(nr)}.txt"
    if not quelle.exists():
        return inhalt
    bloecke = re.split(r"^=== ", quelle.read_text(encoding="utf-8"), flags=re.M)[1:]
    for j, block in enumerate(bloecke, 1):
        kopfzeile, _, koerper = block.partition("\n")
        teile = [t.strip() for t in kopfzeile.split("|")]
        anker, titel = teile[0], teile[1]
        art = teile[2] if len(teile) > 2 else "Schritt für Schritt"
        m = re.search(r"<h[23](?![^>]*ki-dtitel)[^>]*>(?:(?!</h[23]>).)*" + re.escape(anker) + r"(?:(?!</h[23]>).)*</h[23]>", inhalt, re.S)
        if not m:
            raise SystemExit(f"genauer k{nr}: Abschnitt «{anker}» nicht gefunden")
        n = re.search(r"<h[23](?![^>]*ki-dtitel)[\s>]|<!--UEBUNGEN-->", inhalt[m.end():])
        pos = m.end() + n.start() if n else len(inhalt)
        did = f"gz-{int(nr)}-{j}"
        stueck = (f'<div class="gz"><button type="button" class="gz-knopf" data-dialog="{did}" aria-haspopup="dialog">'
                  f'<span class="gz-art">{html.escape(art)}</span><span class="gz-titel">{html.escape(titel)}</span>'
                  f'<span class="gz-plus" aria-hidden="true"></span></button></div>\n'
                  f'<dialog class="ki-dialog gz-dialog" id="{did}" aria-label="{html.escape(titel)}"><div class="ki-dinnen">'
                  f'<button type="button" class="ki-zu" aria-label="Schliessen"></button>'
                  f'<p class="ki-kat">{html.escape(art)}</p><h3 class="ki-dtitel">{html.escape(titel)}</h3>'
                  f'<div class="ki-text">{koerper.strip()}</div></div></dialog>\n')
        inhalt = inhalt[:pos] + stueck + inhalt[pos:]
    return inhalt


def kapitelseite(i: int) -> str:
    slug, nr, name, beschreibung = KAPITEL[i]
    inhalt = (SEITEN / f"{slug}.html").read_text(encoding="utf-8")
    inhalt = genauer(inhalt, nr)
    inhalt = uebungen.einsetzen(inhalt, int(nr), SEITEN / "uebungen")
    teile = abschnitte(inhalt)
    m = re.search(r'<p class="lead">(.*?)</p>\s*', inhalt, re.S)
    lead = m.group(1) if m else html.escape(beschreibung)
    if m:
        inhalt = inhalt[:m.start()] + inhalt[m.end():]
    inhalt = inhalt.replace("<!--UEBERSICHT-->", "")
    inhalt = re.sub(r'(<table class="tabelle".*?</table>)', r'<div class="tabrahmen">\1</div>', inhalt, flags=re.S)
    zaehler = iter(range(1, 1000))
    inhalt = re.sub(r'(<figure class="abb[^"]*"[^>]*>(?:(?!</figure>).)*?<figcaption>)(?:<b>Abbildung [\d.]+</b>\s*)?',
                    lambda m: f'{m.group(1)}<b>Abbildung {nr}.{next(zaehler)}</b> ', inhalt, flags=re.S)
    liste = '<ol class="kk-abschnitte">\n' + "\n".join(
        f'<li data-ziel="{a}"><a href="#{a}"><span class="nr">{n}</span><span class="t">{html.escape(t)}</span><span class="haken" aria-label="gelöst">✓</span></a></li>'
        for a, n, t in teile) + "\n</ol>"
    fragen = re.findall(r'<div class="(?:mc(?![^"]*vorhersage)[^"]*|zahl)" data-id="([^"]+)"', inhalt)
    fbalken = f'<div class="fortschritt" data-kapitel-fragen="{" ".join(fragen)}"><div class="fb"><i></i></div><span class="ft"></span></div>'
    sims = len(re.findall(r'class="sim"', inhalt))
    leiste = ('<button type="button" class="leiste-knopf" aria-controls="abschnitte" aria-expanded="false">'
              '<span class="lk-symbol" aria-hidden="true"><i></i><i></i><i></i></span>'
              '<span class="lk-text"><small>Kapitel ' + str(nr) + '</small><span class="lk-ab">Inhalt</span></span></button>'
              '<div class="leiste-schleier" hidden></div>'
              '<nav class="seitenleiste" id="abschnitte" aria-label="Abschnitte"><button type="button" class="leiste-zu" aria-label="Inhalt schliessen"></button><div class="titel"><small>Kapitel ' + str(nr) + '</small>' + html.escape(name) + '</div>' + fbalken + '<ol>\n' + "\n".join(
        f'<li data-ziel="{a}"><a href="#{a}"><span class="nr">{n}</span><span>{html.escape(t)}</span><span class="haken">✓</span></a></li>'
        for a, n, t in teile) + "\n</ol></nav>")
    kopfband = (f'<header class="kapitelkopf">\n'
                f'<p class="pfad"><a href="index.html">Physik I</a> <span aria-hidden="true">›</span> Kapitel {nr}</p>\n'
                f'<h1><span class="knr">{nr}</span>{name}</h1>\n'
                f'<p class="kk-lead">{lead}</p>\n'
                f'<p class="kk-meta"><span>{len(teile)} Abschnitte</span><span>{len(fragen)} Aufgaben</span><span>{sims} Simulationen</span></p>\n'
                f'{fbalken}\n'
                f'<div class="kk-liste"><div class="kk-titel">Inhalt</div>{liste}</div>\n'
                f'</header>\n' + kernideen(nr))
    wechsel = ['<nav class="kapitelwechsel" aria-label="Kapitelwechsel">']
    if i > 0:
        s_, n, t, _ = KAPITEL[i - 1]
        wechsel.append(f'<a href="{s_}.html"><small>Zurück zu Kapitel {n}</small>{t}</a>')
    if i < len(KAPITEL) - 1:
        s_, n, t, _ = KAPITEL[i + 1]
        wechsel.append(f'<a class="weiter" href="{s_}.html"><small>Weiter mit Kapitel {n}</small>{t}</a>')
    wechsel.append("</nav>")
    return (kopf(f"{nr} {name} · Physik I", beschreibung, slug)
            + '<div class="seite">\n' + leiste
            + '<main class="lesen">\n'
            + kopfband + inhalt + "\n" + "\n".join(wechsel) + "\n</main>\n</div>\n" + FUSS)



def kernideen(nr: str) -> str:
    """Reihe «Das Wichtigste» aus seiten/kernideen/k<nr>.txt: Karten mit Vertiefung im Overlay."""
    datei = SEITEN / "kernideen" / f"k{int(nr)}.txt"
    if not datei.exists():
        return ""
    karten, dialoge = [], []
    for i, block in enumerate(b for b in datei.read_text(encoding="utf-8").split("=== ") if b.strip()):
        kopf_, _, koerper = block.partition("\n")
        art, kat, aussage, bild = [t.strip() for t in kopf_.split("|", 3)]
        did = f"ki-{int(nr)}-{i + 1}"
        if art == "hell":
            name, verh = (bild.split() + ["0.62"])[:2]
            visual = f'<span class="ki-bild"><figure class="abb" data-abb="{name}" data-verh="{verh}"></figure></span>'
            dvisual = f'<figure class="abb" data-abb="{name}" data-verh="{verh}"></figure>'
        else:
            visual = f'<span class="ki-formel">$${bild}$$</span>'
            dvisual = f'<div class="ki-dformel">$${bild}$$</div>'
        karten.append(
            f'<li class="ki {art}"><button type="button" class="ki-karte" data-dialog="{did}" aria-haspopup="dialog">'
            f'<span class="ki-kat">{html.escape(kat)}</span><span class="ki-aussage">{html.escape(aussage)}</span>'
            f'{visual}<span class="ki-plus" aria-hidden="true"></span></button></li>')
        dialoge.append(
            f'<dialog class="ki-dialog" id="{did}" aria-label="{html.escape(kat)}"><div class="ki-dinnen">'
            f'<button type="button" class="ki-zu" aria-label="Schliessen"></button>'
            f'<p class="ki-kat">{html.escape(kat)}</p><h3 class="ki-dtitel">{html.escape(aussage)}</h3>'
            f'{dvisual}<div class="ki-text">{koerper.strip()}</div></div></dialog>')
    return ('<section class="kernideen" aria-label="Das Wichtigste">'
            '<p class="ki-titel"><b>Das Wichtigste.</b> Vier Ideen, die das Kapitel tragen.</p>'
            '<div class="ki-reihe"><ol class="ki-liste">' + "".join(karten) + '</ol></div>'
            '<div class="reihe-pfeile"><button class="rp" data-richtung="-1" aria-label="Zurück"></button>'
            '<button class="rp" data-richtung="1" aria-label="Weiter"></button></div></section>\n'
            + "\n".join(dialoge) + "\n")

LEITBILD = {"einfuehrung": "k1/pendelwurzel", "kinematik": "k2/weitsprung", "dynamik": "k3/konisch",
            "erhaltungsgroessen": "k4/swingby", "starre-koerper": "k5/praezession", "schwingungen": "k6/schwebung",
            "thermodynamik": "k7/isothermen"}


def startseite() -> str:
    eintraege = []
    for slug, nr, name, beschreibung in KAPITEL:
        datei = SEITEN / f"{slug}.html"
        inhalt = datei.read_text(encoding="utf-8") if datei.exists() else ""
        inhalt = uebungen.einsetzen(inhalt, int(nr), SEITEN / "uebungen")
        teile = abschnitte(inhalt)
        fragen = re.findall(r'<div class="(?:mc(?![^"]*vorhersage)[^"]*|zahl)" data-id="([^"]+)"', inhalt)
        sims = len(re.findall(r'class="sim"', inhalt))
        liste = "".join(f"<li>{html.escape(t)}</li>" for _, n, t in teile if t not in ("Übungsaufgaben", "Zusammenfassung"))
        eintraege.append(
            f'<li class="kkarte farbe-{nr}"><a href="{slug}.html"><span class="kz">Kapitel {nr}</span>'
            f'<span class="kname">{name}</span>'
            f'<span class="kbeschr">{html.escape(beschreibung)}</span>'
            f'<span class="kbild"><figure class="abb" data-abb="{LEITBILD[slug]}" data-verh="0.62"></figure></span>'
            f'<span class="kfuss"><span class="fortschritt" data-kapitel-fragen="{" ".join(fragen)}"><span class="fb"><i></i></span><span class="ft"></span></span>'
            f'<span class="kpfeil" aria-hidden="true"></span></span></a></li>')
    inhalt = (SEITEN / "index.html").read_text(encoding="utf-8")
    inhalt = inhalt.replace("<!--INHALT-->", '<div class="reihe"><ol class="inhalt karten">\n' + "\n".join(eintraege) + "\n</ol></div>"
                            '<div class="reihe-pfeile"><button class="rp" data-richtung="-1" aria-label="Zurück"></button><button class="rp" data-richtung="1" aria-label="Weiter"></button></div>')
    return (kopf("Physik I: Klassische Mechanik und Thermodynamik",
                 "Ein Kurs zur klassischen Mechanik und Thermodynamik mit Herleitungen, Simulationen und Kontrollfragen.",
                 None)
            + '<main class="startseite">\n' + inhalt + "\n</main>\n" + FUSS)


def main() -> None:
    (WURZEL / "index.html").write_text(startseite(), encoding="utf-8")
    for i, (slug, *_r) in enumerate(KAPITEL):
        (WURZEL / f"{slug}.html").write_text(kapitelseite(i), encoding="utf-8")
    print("Seiten erzeugt:", 1 + len(KAPITEL))


if __name__ == "__main__":
    main()
