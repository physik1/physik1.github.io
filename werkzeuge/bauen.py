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
    ("einfuehrung", 1, "Einführung", "Methoden der Physik, Grössen und Einheiten, Dimensionsanalyse und Aufbau der Mechanik."),
    ("kinematik", 2, "Kinematik", "Ort, Geschwindigkeit und Beschleunigung als Vektoren, Würfe, Kreisbewegungen."),
    ("dynamik", 3, "Dynamik", "Newtonsche Axiome, Kräfte, Reibung, beschleunigte Bezugssysteme und Gravitation."),
    ("erhaltungsgroessen", 4, "Erhaltungsgrössen", "Energie, Impuls und Drehimpuls, Stösse, Raketen und das Zweikörperproblem mit den Keplerschen Gesetzen."),
    ("starre-koerper", 5, "Starre Körper", "Schwerpunkt, Gleichgewicht, Trägheitsmoment, Drehimpuls, Kreisel und rollende Körper."),
    ("schwingungen", 6, "Schwingungen", "Harmonischer Oszillator, Dämpfung, erzwungene Schwingungen, Resonanz, Überlagerung und gekoppelte Schwingungen."),
    ("thermodynamik", 7, "Thermodynamik", "Temperatur und Wärme, ideales Gas, kinetische Gastheorie, erster Hauptsatz, Kreisprozesse, zweiter Hauptsatz und Entropie, Phasenübergänge, reale Gase."),
    ("mathematik", "M", "Mathematische Werkzeuge", "Vektoren, Ableitung und Integral, Taylorentwicklung, Koordinaten, Vektoranalysis, komplexe Zahlen und Differentialgleichungen."),
]


def kap_marke(nr) -> str:
    """«Kapitel 3» für die Kapitel, «Ergänzung» für den Werkzeugteil M."""
    return f"Kapitel {nr}" if str(nr).isdigit() else "Ergänzung"


def skript_pdf_link(nr) -> str:
    """Link auf das passende Kapitel- bzw. Anhang-PDF des Skripts (skript/kapitel/, vom Skript-Workflow erzeugt)."""
    datei = f"kapitel-{nr}.pdf" if str(nr).isdigit() else "anhang-a.pdf"
    if not (WURZEL / "skript" / "kapitel" / datei).exists():
        return ""
    text = f"Skript-Kapitel {nr} als PDF" if str(nr).isdigit() else "Skript-Anhang A als PDF"
    return f'<a class="kk-formeln kk-pdf" href="skript/kapitel/{datei}" target="_blank" rel="noopener">{text} ›</a>'


def nr_praefix(nr) -> str:
    """Präfix für Abbildungs- und Aufgabennummern: «3.» in Kapiteln, leer im Werkzeugteil."""
    return f"{nr}." if str(nr).isdigit() else ""

EMBLEM = {"einfuehrung": "groessen", "kinematik": "wurf", "dynamik": "kanone", "erhaltungsgroessen": "kepler",
          "starre-koerper": "rad", "schwingungen": "schwingung", "thermodynamik": "kreisprozess", "mathematik": "taylor"}

KATEX = "assets/katex"  # KaTeX 0.16.11, lokal (MIT-Lizenz)

H2 = re.compile(r'<h2 id="([^"]+)"><span class="nr">([^<]*)</span>(.*?)</h2>', re.S)


def kopf(titel: str, beschreibung: str, aktiv: str | None) -> str:
    cur = lambda sl: ' aria-current="page"' if sl == aktiv else ""
    haupt = "\n".join(f'<a href="{slug}.html"{cur(slug)}><span class="nr">{nr}</span>{name}</a>'
                      for slug, nr, name, _ in KAPITEL if str(nr).isdigit())
    mathe = "\n".join(f'<a class="nk-mathe" href="{slug}.html"{cur(slug)}><span class="nr">∫</span>{name}</a>'
                       for slug, nr, name, _ in KAPITEL if not str(nr).isdigit())
    kap = (f'<div class="nk-innen"><div class="nk-spalte nk-haupt"><p class="nk-kopf">Kapitel</p>\n{haupt}\n</div>'
           f'<div class="nk-spalte"><p class="nk-kopf">Ergänzung</p>\n{mathe}\n'
           '<p class="nk-kopf nk-extra">Nachschlagen</p><a class="nk-extra" href="formelsammlung.html">Formelsammlung</a>'
           '<a class="nk-extra" href="skript/Physik1_Skript.pdf" target="_blank" rel="noopener">Skript (PDF)</a></div>'
           '<div class="nk-spalte nk-extra"><p class="nk-kopf">Üben</p><a href="index.html#galerie-titel">Simulationen</a>'
           '<a href="index.html#formeln-titel">Grundgleichungen</a><a href="index.html#pruefung-titel">Prüfungsvorbereitung</a><a href="forum.html">Forum</a></div></div>')
    im_kapitel = any(slug == aktiv for slug, *_ in KAPITEL)
    nav = ('<div class="nav-kap"><button type="button" class="nav-kap-knopf" aria-expanded="false" aria-controls="nav-kap-liste"'
           + (' data-aktiv' if im_kapitel else '') + '>Kapitel<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
           + f'<div class="nav-kap-liste" id="nav-kap-liste">\n{kap}\n</div></div>'
           + f'\n<a class="nav-formeln" href="formelsammlung.html"{" aria-current=\"page\"" if aktiv == "formelsammlung" else ""}>Formeln</a>'
           + f'\n<a class="nav-skript" href="skript.html"{" aria-current=\"page\"" if aktiv == "skript" else ""}>Skript</a>')
    forum_knopf = (f'<a class="kopf-forum" href="forum.html"{" aria-current=\"page\"" if aktiv == "forum" else ""}>'
                   '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 4.5h13v8.5H9l-3.5 3v-3h-2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 8.2h6M7 10.6h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>Forum</span></a>')
    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(titel)}</title>
<meta name="description" content="{html.escape(beschreibung)}">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<script>/* Einstellungen vor dem ersten Zeichnen anwenden */(function(){{var d=document.documentElement,e={{}},m=matchMedia("(prefers-color-scheme: dark)"),r=matchMedia("(prefers-reduced-motion: reduce)");try{{e=JSON.parse(localStorage.getItem("p1-einstellungen"))||{{}}}}catch(x){{}}function an(){{d.toggleAttribute("data-dunkel",e.design=="dunkel"||(e.design!="hell"&&m.matches));d.toggleAttribute("data-ruhig",e.bewegung=="reduziert"||r.matches);if(e.schrift=="gross"||e.schrift=="sehr-gross")d.setAttribute("data-schrift",e.schrift);else d.removeAttribute("data-schrift")}}window.p1Einst=function(n){{if(n)e=n;an()}};an();m.addEventListener("change",function(){{an();dispatchEvent(new Event("p1-design"))}});if(e.statistik!="aus"){{var b=document.createElement("script");b.defer=true;b.src="https://static.cloudflareinsights.com/beacon.min.js";b.setAttribute("data-cf-beacon",'{{"token": "dfbb563fdbab43fb80fe500fa1ead89a"}}');document.head.appendChild(b)}}}})();</script>
<script>/* Ausgeblendete Bereiche: Abfrage sofort starten, Inhalt bis zur Antwort verbergen (höchstens 1.5 s) */(function(){{var d=document.documentElement,c=null,a=false,v=false;try{{c=JSON.parse(localStorage.getItem("p1-sperre"));var k=JSON.parse(localStorage.getItem("p1-konto"));a=!!(k&&k.admin)||!!localStorage.getItem("p1-verwaltung");v=sessionStorage.getItem("p1-sperre-vorschau")=="1"}}catch(x){{}}window.p1Sperre=fetch("https://rueckmeldung.physik1.workers.dev/sperre").then(function(r){{return r.json()}}).catch(function(){{return null}});if((!a||v)&&(!c||(c.bereiche&&c.bereiche.length))){{d.setAttribute("data-sperre-warten","");setTimeout(function(){{d.removeAttribute("data-sperre-warten")}},1500)}}}})();</script>
<link rel="stylesheet" href="{KATEX}/katex.min.css">
<link rel="stylesheet" href="assets/style.css">
<script defer src="{KATEX}/katex.min.js"></script>
<script defer src="{KATEX}/auto-render.min.js"></script>
<script type="module" src="assets/main.js"></script>
<script type="module" src="assets/statistik.js"></script>
<script type="module" src="assets/konto.js"></script>
<script type="module" src="assets/einstellungen.js"></script>
<script type="module" src="assets/sperre.js"></script>
<script type="module" src="assets/markieren.js"></script>
</head>
<body>
<header class="kopf"><div class="kopf-innen">
<a class="marke" href="index.html" aria-label="Physik I, Startseite"><svg class="signet" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 19.5c-3.2-2.4-8.6-3.6-13.4-1.6C11.3 21 8.6 29.4 10.2 37.6c1.7 8.6 7.3 17.4 13.6 18.6 3.2.6 5.2-1 8.2-1s5 1.6 8.2 1c6.3-1.2 11.9-10 13.6-18.6 1.6-8.2-1.1-16.6-8.4-19.7-4.8-2-10.2-.8-13.4 1.6z" fill="var(--logo,#121826)"/><path d="M33.6 15.2c.6-4.8 4.6-8.6 11-9.4-.4 5.6-4.6 9.6-11 9.4z" fill="var(--logo,#121826)"/><path d="M31.6 19.2c.2-4.2-1.2-7.6-4.4-10" fill="none" stroke="var(--logo,#121826)" stroke-width="2.8" stroke-linecap="round"/><g stroke="var(--papier,#fff)" stroke-linecap="round" fill="none"><path d="M17.6 26.5h28.8" stroke-width="2.4"/><path d="M25.6 26.5v11.1M32 26.5v11.1M38.4 26.5v11.1M44.8 26.5v11.1M19.2 26.5l-7.2 11.6" stroke-width="1.5"/></g><g fill="var(--papier,#fff)"><circle cx="25.6" cy="40.6" r="3"/><circle cx="32" cy="40.6" r="3"/><circle cx="38.4" cy="40.6" r="3"/><circle cx="44.8" cy="40.6" r="3"/></g><circle cx="11.7" cy="38.5" r="3" fill="var(--papier,#fff)" stroke="var(--logo,#121826)" stroke-width="1.4"/></svg><span class="marke-wort">Physik I</span></a>
{forum_knopf}
<button class="konto-knopf konto-oeffnen" type="button" data-dialog="konto" aria-haspopup="dialog" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="7" r="3.3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.8 16.5c.9-3 3.4-4.6 6.2-4.6s5.3 1.6 6.2 4.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>Anmelden</span></button>
<button class="menue-knopf" type="button" aria-expanded="false" aria-controls="kapitelnav">Menü</button>
<nav class="kapitelnav" id="kapitelnav" aria-label="Kapitel">
{nav}
</nav>
</div></header>
<div class="nav-schleier" aria-hidden="true"></div>
"""


def _fuss() -> str:
    kap = "".join(f'<li><a href="{sl}.html">{f"{n}&#8194;" if str(n).isdigit() else ""}{html.escape(t)}</a></li>' for sl, n, t, _ in KAPITEL)
    return ('<footer class="fuss"><div class="innen">'
            '<div class="fuss-marke"><p class="fm-titel">Physik I</p><p>Klassische Mechanik und Thermodynamik mit Herleitungen, '
            'Simulationen und Kontrollfragen.</p></div>'
            f'<div><p class="fuss-kopf">Kapitel</p><ul>{kap}</ul></div>'
            '<div><p class="fuss-kopf">Kurs</p><ul><li><a href="index.html#lernweg-titel">Aufbau eines Abschnitts</a></li>'
            '<li><a href="index.html#galerie-titel">Simulationen</a></li><li><a href="index.html#formeln-titel">Grundgleichungen</a></li><li><a href="formelsammlung.html">Formelsammlung</a></li><li><a href="forum.html">Forum</a></li><li><a href="skript/Physik1_Skript.pdf" class="sk-pdf" target="_blank" rel="noopener">Skript (PDF)</a></li><li class="rm-nur"><button type="button" class="rm-oeffnen fuss-rm" data-dialog="rueckmeldung" aria-haspopup="dialog">Rückmeldung geben</button></li>'
            '<li><a href="index.html#pruefung-titel">Prüfungsvorbereitung</a></li><li><a href="index.html#darstellung">Notation und Farben</a></li>'
            '<li class="konto-nur" hidden><button type="button" class="konto-oeffnen fuss-rm" data-dialog="konto" aria-haspopup="dialog">Anmelden und Fortschritt synchronisieren</button></li>'
            '<li><button type="button" class="einst-oeffnen fuss-rm" data-dialog="einstellungen" aria-haspopup="dialog">Einstellungen</button></li>'
            '<li class="verwaltung-nur" hidden><a href="verwaltung.html">Verwaltung</a></li><li><a href="datenschutz.html">Datenschutz</a></li></ul></div>'
            '<p class="fuss-klein">Es handelt sich um eine studentische Ausarbeitung. Offensichtliche Rechen- und Vorzeichenfehler der Mitschrift wurden stillschweigend korrigiert. '
            'Massgebend sind die Vorlesung und die offiziellen Unterlagen der Dozierenden. '
            'Fehler im Skript oder auf der Website bitte <a href="index.html#hinweis">melden</a>, auch wenn du dir nicht sicher bist; die Meldungen sind anonym. '
            'Der Lernfortschritt wird in diesem Browser gespeichert, mit freiwilliger Anmeldung auch geräteübergreifend. Die Nutzung wird anonym und ohne Cookies ausgewertet (<a href="datenschutz.html">Datenschutz</a>).</p>'
            '<p class="fuss-klein fuss-lizenz">&copy; 2026 Prof. Dr. Daniela Rupp und Mitwirkende. Texte, Abbildungen und Skript stehen unter der Lizenz '
            '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de" rel="license noopener" target="_blank">CC BY-NC-SA 4.0</a>, '
            'der Quellcode (Seiten, Simulationen, Werkzeuge) unter der <a href="https://github.com/physik1/physik1.github.io/blob/main/LICENSE-CODE" rel="noopener" target="_blank">MIT-Lizenz</a>. '
            'Ausgenommen sind Forumsbeiträge sowie die eingebundenen Schriften, KaTeX und PDF.js (eigene Lizenzen).</p>'
            '</div></footer>')


STELLE_BLOCK = (
    '<div class="rm-stelle" hidden><p class="rm-stelle-titel">Markierte Stelle</p><ol class="rm-stellen"></ol>'
    '<label class="rm-stelle-bildwahl" hidden><input type="checkbox" name="bild_mit" checked><span>Bildausschnitte mitsenden</span></label></div>'
    '<button type="button" class="rm-markieren-knopf"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7V4.5a1 1 0 0 1 1-1H7M13 3.5h2.5a1 1 0 0 1 1 1V7M16.5 13v2.5a1 1 0 0 1-1 1H13M7 16.5H4.5a1 1 0 0 1-1-1V13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M7.5 10h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
    '<span>{}</span></button>'
)


RUECKMELDUNG = (
    '<button type="button" class="rm-oeffnen rm-knopf" data-dialog="rueckmeldung" aria-haspopup="dialog">'
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h12a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 14H9l-4 3v-3H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    '<span>Rückmeldung</span></button>'
    '<dialog class="ki-dialog rm-dialog" id="rueckmeldung" aria-label="Rückmeldung"><div class="ki-dinnen">'
    '<button type="button" class="ki-zu" aria-label="Schliessen"></button>'
    '<p class="ki-kat">Rückmeldung</p><h3 class="ki-dtitel">Fehler gefunden oder etwas unklar?</h3>'
    '<form class="rm-form" novalidate>'
    '<fieldset class="rm-arten"><legend>Art</legend>'
    + "".join(f'<label><input type="radio" name="art" value="{a}"{" checked" if i == 0 else ""}><span>{t}</span></label>'
              for i, (a, t) in enumerate([("Fehler", "Fehler"), ("Unklar", "Unklar"), ("Vorschlag", "Vorschlag"), ("Lob", "Lob")]))
    + '</fieldset>'
    + STELLE_BLOCK.format("Stelle auf der Seite markieren") +
    '<label class="rm-feld"><span>Betrifft</span><select name="abschnitt"></select></label>'
    '<label class="rm-feld"><span>Beschreibung</span><textarea name="text" rows="6" maxlength="4000" required '
    'placeholder="Was ist falsch oder unklar? Nenne wenn möglich die Gleichung, Abbildung oder Aufgabe."></textarea></label>'
    '<label class="rm-topf" aria-hidden="true">Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label>'
    '<p class="rm-hinweis">Auch bei Unsicherheit gerne melden, jede Meldung hilft. Die Meldung ist anonym und wird ohne Namen übermittelt. Bitte keine persönlichen Angaben machen.</p>'
    '<div class="rm-fuss"><button type="submit" class="knopf primaer">Senden</button><p class="rm-status" role="status" aria-live="polite"></p></div>'
    '</form></div></dialog>'
)
KONTO = (
    '<dialog class="ki-dialog konto-dialog" id="konto" aria-label="Konto"><div class="ki-dinnen">'
    '<button type="button" class="ki-zu" aria-label="Schliessen"></button>'
    '<p class="ki-kat">Konto</p><h3 class="ki-dtitel">Mitreden im Forum</h3>'
    '<div class="konto-inhalt"></div>'
    '<p class="konto-einst"><button type="button" class="einst-oeffnen konto-einst-knopf" data-dialog="einstellungen" aria-haspopup="dialog"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg><span>Einstellungen</span></button></p>'
    '</div></dialog>'
)
EINSTELLUNGEN = (
    '<dialog class="ki-dialog es-dialog" id="einstellungen" aria-label="Einstellungen"><div class="ki-dinnen">'
    '<button type="button" class="ki-zu" aria-label="Schliessen"></button>'
    '<p class="ki-kat">Einstellungen</p><h3 class="ki-dtitel">Darstellung und Daten</h3>'
    '<div class="es-gruppe es-forumname" hidden><h4>Forum</h4>'
    '<form class="es-namenform" novalidate><label class="es-titel" for="es-name">Benutzername</label>'
    '<div class="es-namenzeile"><input id="es-name" name="name" minlength="3" maxlength="24" autocomplete="off" spellcheck="false" required>'
    '<input name="rolle" class="es-rolle" maxlength="24" autocomplete="off" aria-label="Rolle" placeholder="Rolle" hidden>'
    '<button type="submit" class="knopf primaer">Speichern</button>'
    '<button type="button" class="knopf leise es-zufall">Zufälligen Namen erzeugen</button></div>'
    '<p class="es-erkl es-name-erkl"></p><p class="es-namenfehler" role="alert"></p></form>'
    '<p class="es-erkl es-name-ohne" hidden></p></div>'
    '<div class="es-gruppe"><h4>Darstellung</h4>'
    '<fieldset class="es-wahl"><legend>Design</legend><div class="es-seg"><label><input type="radio" name="design" value="auto"><span>Automatisch</span></label><label><input type="radio" name="design" value="hell"><span>Hell</span></label><label><input type="radio" name="design" value="dunkel"><span>Dunkel</span></label></div><p class="es-erkl">«Automatisch» folgt der Einstellung des Geräts.</p></fieldset>'
    '<fieldset class="es-wahl"><legend>Schriftgrösse im Text</legend><div class="es-seg"><label><input type="radio" name="schrift" value="normal"><span>Normal</span></label><label><input type="radio" name="schrift" value="gross"><span>Gross</span></label><label><input type="radio" name="schrift" value="sehr-gross"><span>Sehr gross</span></label></div></fieldset>'
    '<fieldset class="es-wahl"><legend>Bewegung</legend><div class="es-seg"><label><input type="radio" name="bewegung" value="auto"><span>Automatisch</span></label><label><input type="radio" name="bewegung" value="reduziert"><span>Reduziert</span></label></div><p class="es-erkl">«Reduziert» schaltet Einblendungen und laufende Animationen der Startseite ab.</p></fieldset>'
    '</div><div class="es-gruppe"><h4>Simulationen</h4>'
    '<fieldset class="es-wahl"><legend>Standard-Wiedergabe</legend><div class="es-seg"><label><input type="radio" name="tempo" value="0.25"><span>0.25×</span></label><label><input type="radio" name="tempo" value="0.5"><span>0.5×</span></label><label><input type="radio" name="tempo" value="1"><span>1× Echtzeit</span></label></div><p class="es-erkl">Gemessene Zeiten bleiben physikalisch korrekt; nur die Darstellung läuft langsamer.</p></fieldset>'
    '</div><div class="es-gruppe"><h4>Daten</h4>'
    '<fieldset class="es-wahl"><legend>Anonyme Nutzungsstatistik</legend><div class="es-seg"><label><input type="radio" name="statistik" value="an"><span>Ein</span></label><label><input type="radio" name="statistik" value="aus"><span>Aus</span></label></div><p class="es-erkl">Hilft zu erkennen, welche Teile genutzt werden. Keine Cookies, keine persönlichen Daten. <a href="datenschutz.html#ds-statistik">Details</a></p></fieldset>'
    '<div class="es-zeile"><div><p class="es-titel">Lernfortschritt</p><p class="es-erkl">Setzt alle beantworteten Fragen und Aufgaben zurück, mit Anmeldung auch beim Konto.</p></div>'
    '<button type="button" class="knopf leise es-zuruecksetzen">Zurücksetzen</button></div>'
    '</div><div class="es-gruppe es-konto" hidden><h4>Konto</h4>'
    '<div class="es-zeile"><p class="es-erkl es-konto-text"></p><button type="button" class="knopf es-anmelden">Anmelden</button></div>'
    '<div class="es-zeile"><p class="es-erkl es-loeschen-text">Löscht die anonyme Kennung samt gespeichertem Fortschritt und Einstellungen endgültig.</p><button type="button" class="knopf leise es-loeschen" hidden>Konto löschen</button></div>'
    '</div><p class="es-status" role="status" aria-live="polite"></p></div></dialog>'
)
FUSS = _fuss() + RUECKMELDUNG + KONTO + EINSTELLUNGEN

# Rückmeldung zum Skript-PDF (Startseite, Bereich «Das Skript»), landet als Issue im Skript-Repo
SKRIPT_RUECKMELDUNG = (
    '<dialog class="ki-dialog rm-dialog skrm-dialog" id="rueckmeldung-skript" aria-label="Rückmeldung zum Skript"><div class="ki-dinnen">'
    '<button type="button" class="ki-zu" aria-label="Schliessen"></button>'
    '<p class="ki-kat">Rückmeldung zum Skript</p><h3 class="ki-dtitel">Hinweis zum Skript</h3>'
    '<p class="skrm-einleitung">Je genauer die Stelle, desto schneller ist sie korrigiert. Die Meldung geht direkt an die Bearbeitung des Skripts.</p>'
    '<form class="rm-form" novalidate>'
    '<fieldset class="rm-arten skrm-arten"><legend>Art</legend>'
    + "".join(f'<label><input type="radio" name="art" value="{a}"{" checked" if i == 0 else ""}><span>{t}</span></label>'
              for i, (a, t) in enumerate([("Fehler", "Fehler"), ("Unklar", "Unklar"), ("Vorschlag", "Vorschlag")]))
    + '</fieldset>'
    + '<div class="skrm-zwei"><label class="rm-feld"><span>Kapitel</span><select name="kapitel" required></select></label>'
    '<label class="rm-feld"><span>Unterkapitel</span><select name="abschnitt"></select></label></div>'
    # ausserhalb des Skript-Viewers: zuerst Kapitel wählen, dann öffnet «markieren» das Skript genau dort
    '<p class="skrm-markier-hinweis">Zuerst Kapitel und, wenn möglich, Unterkapitel wählen. «Stelle im Skript markieren» öffnet das Skript dann genau dort.</p>'
    + STELLE_BLOCK.format("Stelle im Skript markieren") +
    '<div class="skrm-zwei skrm-ort"><label class="rm-feld"><span>Seite im PDF <i>(falls bekannt)</i></span><input type="number" name="seite" min="1" max="999" inputmode="numeric" placeholder="z. B. 175"></label>'
    '<label class="rm-feld"><span>Genaue Stelle <i>(falls bekannt)</i></span><input type="text" name="stelle" maxlength="160" placeholder="z. B. Gleichung (6.30), Abbildung 6.11"></label></div>'
    '<label class="rm-feld"><span>Was ist falsch oder unklar?</span><textarea name="text" rows="6" maxlength="4000" required '
    'placeholder="Beschreibe den Fehler und, wenn möglich, wie es richtig wäre."></textarea></label>'
    '<label class="rm-topf" aria-hidden="true">Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label>'
    '<p class="rm-hinweis">Auch bei Unsicherheit gerne melden, jede Meldung hilft. Die Meldung ist anonym und wird ohne Namen übermittelt. Bitte keine persönlichen Angaben machen.</p>'
    '<div class="rm-fuss"><button type="submit" class="knopf primaer">Senden</button><p class="rm-status" role="status" aria-live="polite"></p></div>'
    '</form></div></dialog>'
)


def abschnitte(inhalt: str):
    return [(i, nr, re.sub(r"<[^>]+>", "", t).strip()) for i, nr, t in H2.findall(inhalt)]


def genauer(inhalt: str, nr: str) -> str:
    """Fügt «Genauer erklärt»-Overlays aus seiten/genauer/kN.txt am Ende des genannten Abschnitts ein."""
    quelle = SEITEN / "genauer" / f"k{nr}.txt"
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
        did = f"gz-{nr}-{j}"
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
    inhalt = re.sub(r'<div class="sim" data-sim="([^"]+)" data-nr="([^"]+)"', r'<div class="sim" id="sim-\2" data-sim="\1" data-nr="\2"', inhalt)
    inhalt = uebungen.einsetzen(inhalt, nr, SEITEN / "uebungen")
    teile = abschnitte(inhalt)
    m = re.search(r'<p class="lead">(.*?)</p>\s*', inhalt, re.S)
    lead = m.group(1) if m else html.escape(beschreibung)
    if m:
        inhalt = inhalt[:m.start()] + inhalt[m.end():]
    inhalt = inhalt.replace("<!--UEBERSICHT-->", "")
    inhalt = re.sub(r'(<table class="tabelle".*?</table>)', r'<div class="tabrahmen">\1</div>', inhalt, flags=re.S)
    zaehler = iter(range(1, 1000))
    inhalt = re.sub(r'(<figure class="abb[^"]*"[^>]*>(?:(?!</figure>).)*?<figcaption>)(?:<b>Abbildung [\d.]+</b>\s*)?',
                    lambda m: f'{m.group(1)}<b>Abbildung {nr_praefix(nr)}{next(zaehler)}</b> ', inhalt, flags=re.S)
    liste = '<ol class="kk-abschnitte">\n' + "\n".join(
        f'<li data-ziel="{a}"><a href="#{a}"><span class="nr">{n}</span><span class="t">{html.escape(t)}</span><span class="haken" aria-label="gelöst">✓</span></a></li>'
        for a, n, t in teile) + "\n</ol>"
    fragen = re.findall(r'<div class="(?:mc(?![^"]*vorhersage)[^"]*|zahl)" data-id="([^"]+)"', inhalt)
    fbalken = f'<div class="fortschritt" data-kapitel-fragen="{" ".join(fragen)}"><div class="fb"><i></i></div><span class="ft"></span></div>'
    sims = len(re.findall(r'class="sim"', inhalt))
    leiste = ('<button type="button" class="leiste-knopf" aria-controls="abschnitte" aria-expanded="false">'
              '<span class="lk-symbol" aria-hidden="true"><i></i><i></i><i></i></span>'
              '<span class="lk-text"><small>' + kap_marke(nr) + '</small><span class="lk-ab">Inhalt</span></span></button>'
              '<div class="leiste-schleier" hidden></div>'
              '<nav class="seitenleiste" id="abschnitte" aria-label="Abschnitte"><button type="button" class="leiste-zu" aria-label="Inhalt schliessen"></button><div class="titel"><small>' + kap_marke(nr) + '</small>' + html.escape(name) + '</div>' + fbalken + '<ol>\n' + "\n".join(
        f'<li data-ziel="{a}"><a href="#{a}"><span class="nr">{n}</span><span>{html.escape(t)}</span><span class="haken">✓</span></a></li>'
        for a, n, t in teile) + f'\n</ol><a class="leiste-formeln" href="formelsammlung.html?kapitel={nr}">Formelsammlung {kap_marke(nr) if str(nr).isdigit() else "Mathematik"}</a></nav>')
    knr = f'<span class="knr">{nr}</span>' if str(nr).isdigit() else ""
    kopfband = (f'<header class="kapitelkopf">\n'
                f'<p class="pfad"><a href="index.html">Physik I</a> <span aria-hidden="true">›</span> {kap_marke(nr)}</p>\n'
                f'<h1>{knr}{name}</h1>\n'
                f'<p class="kk-lead">{lead}</p>\n'
                f'<p class="kk-meta"><span>{len(teile)} Abschnitte</span><span class="kk-fragen">{len(fragen)} Aufgaben</span><span class="kk-sims">{sims} Simulationen</span><a class="kk-formeln" href="formelsammlung.html?kapitel={nr}">Formeln zu {kap_marke(nr).replace("Ergänzung", "den Werkzeugen")} ›</a>{skript_pdf_link(nr)}</p>\n'
                f'{fbalken}\n'
                f'<nav class="kk-liste" aria-label="Übersicht des Kapitels"><div class="kk-titel">In diesem Kapitel</div>{liste}</nav>\n'
                f'</header>\n' + kernideen(nr))
    wechsel = ['<nav class="kapitelwechsel" aria-label="Kapitelwechsel">']
    if i > 0:
        s_, n, t, _ = KAPITEL[i - 1]
        wechsel.append(f'<a href="{s_}.html"><small>Zurück zu {kap_marke(n)}</small>{t}</a>')
    if i < len(KAPITEL) - 1:
        s_, n, t, _ = KAPITEL[i + 1]
        wechsel.append(f'<a class="weiter" href="{s_}.html"><small>Weiter mit {kap_marke(n)}</small>{t}</a>')
    wechsel.append("</nav>")
    return (kopf(f"{nr} {name} · Physik I", beschreibung, slug)
            + '<div class="seite">\n' + leiste
            + '<main class="lesen">\n'
            + kopfband + inhalt + "\n" + "\n".join(wechsel) + "\n</main>\n</div>\n" + FUSS)



def kernideen(nr: str) -> str:
    """Reihe «Das Wichtigste» aus seiten/kernideen/k<nr>.txt: Karten mit Vertiefung im Overlay."""
    datei = SEITEN / "kernideen" / f"k{nr}.txt"
    if not datei.exists():
        return ""
    karten, dialoge = [], []
    for i, block in enumerate(b for b in datei.read_text(encoding="utf-8").split("=== ") if b.strip()):
        kopf_, _, koerper = block.partition("\n")
        art, kat, aussage, bild = [t.strip() for t in kopf_.split("|", 3)]
        did = f"ki-{nr}-{i + 1}"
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
            '<p class="ki-titel"><b>Kernideen des Kapitels</b></p>'
            '<div class="ki-reihe"><ol class="ki-liste">' + "".join(karten) + '</ol></div>'
            '<div class="reihe-pfeile"><button class="rp" data-richtung="-1" aria-label="Zurück"></button>'
            '<button class="rp" data-richtung="1" aria-label="Weiter"></button></div></section>\n'
            + "\n".join(dialoge) + "\n")

LEITBILD = {"einfuehrung": "k1/pendelwurzel", "kinematik": "k2/weitsprung", "dynamik": "k3/konisch",
            "erhaltungsgroessen": "k4/swingby", "starre-koerper": "k5/praezession", "schwingungen": "k6/schwebung",
            "thermodynamik": "k7/isothermen", "mathematik": "kM/taylor"}


GALERIE = [  # (Simulation, Abbildung als Vorschau)
    ("wurf", "k2/winkel"), ("coriolis", "k3/coriolis"), ("kepler", "k4/flaechensatz"), ("billard", "k4/billard"),
    ("rollen", "k5/wettlauf"), ("kreisel", "k5/praezession"), ("erzwungen", "k6/resonanz"), ("gekoppelt", "k6/moden"),
    ("gas", "k7/maxwell"), ("kreisprozess", "k7/vierprozesse"),
]


def sim_titel(name: str) -> str:
    m = re.search(r'titel:\s*"([^"]+)"', (WURZEL / "assets" / "sims" / f"{name}.js").read_text(encoding="utf-8"))
    return m.group(1) if m else name


def startseite() -> str:
    eintraege = []
    alle_fragen, n_sims, n_abb, n_ue, n_gz, n_ki, sim_ort = [], 0, 0, 0, 0, 0, {}
    for slug, nr, name, beschreibung in KAPITEL:
        datei = SEITEN / f"{slug}.html"
        inhalt = datei.read_text(encoding="utf-8") if datei.exists() else ""
        inhalt = uebungen.einsetzen(inhalt, nr, SEITEN / "uebungen")
        teile = abschnitte(inhalt)
        fragen = re.findall(r'<div class="(?:mc(?![^"]*vorhersage)[^"]*|zahl)" data-id="([^"]+)"', inhalt)
        sims = len(re.findall(r'class="sim"', inhalt))
        alle_fragen += fragen
        n_sims += sims
        n_abb += len(re.findall(r'<figure class="abb', inhalt))
        n_ue += len(re.findall(r'class="uebung"', inhalt))
        for f_ in [SEITEN / "genauer" / f"k{nr}.txt", SEITEN / "kernideen" / f"k{nr}.txt"]:
            if f_.exists():
                anz = len(re.findall(r"^=== ", f_.read_text(encoding="utf-8"), re.M))
                if "genauer" in str(f_): n_gz += anz
                else: n_ki += anz
        for sname, snr in re.findall(r'<div class="sim" data-sim="([^"]+)" data-nr="([^"]+)"', inhalt):
            sim_ort[sname] = (slug, snr, name)
        liste = "".join(f"<li>{html.escape(t)}</li>" for _, n, t in teile if t not in ("Übungsaufgaben", "Zusammenfassung"))
        eintraege.append(
            f'<li class="kkarte farbe-{nr}"><a href="{slug}.html"><span class="kz">{kap_marke(nr)}</span>'
            f'<span class="kname">{name}</span>'
            f'<span class="kbeschr">{html.escape(beschreibung)}</span>'
            f'<span class="kbild"><figure class="abb" data-abb="{LEITBILD[slug]}" data-verh="0.62"></figure></span>'
            f'<span class="kfuss"><span class="fortschritt" data-kapitel-fragen="{" ".join(fragen)}"><span class="fb"><i></i></span><span class="ft"></span></span>'
            f'<span class="kpfeil" aria-hidden="true"></span></span></a></li>')
    inhalt = (SEITEN / "index.html").read_text(encoding="utf-8")
    zahlen = [(n_sims, "Simulationen", "lösen die Bewegungsgleichungen numerisch"),
              (n_abb, "Abbildungen", "in einheitlichem Farbcode"),
              (len(alle_fragen), "Fragen", "mit begründeter Rückmeldung"),
              (n_gz + n_ki, "Vertiefungen", "Kernideen und ausführliche Herleitungen")]
    inhalt = inhalt.replace("<!--KENNZAHLEN-->", '<section class="kennzahlen" aria-label="Der Kurs in Zahlen"><ul>' + "".join(
        f'<li><b data-zahl="{z}">{z}</b><span class="kz-name">{t}</span><span class="kz-text">{u}</span></li>' for z, t, u in zahlen) + "</ul></section>")
    karten = []
    for sname, abb in GALERIE:
        if sname not in sim_ort:
            continue
        sslug, snr, kname = sim_ort[sname]
        karten.append(f'<li class="gk"><a href="{sslug}.html#sim-{snr}"><span class="gk-nr">Simulation {snr}</span>'
                      f'<span class="gk-titel">{html.escape(sim_titel(sname))}</span><span class="gk-kap">{kname}</span>'
                      f'<span class="gk-bild"><figure class="abb" data-abb="{abb}" data-verh="0.62"></figure></span>'
                      f'<span class="gk-los">Öffnen</span></a></li>')
    inhalt = inhalt.replace("<!--SIMGALERIE-->", '<div class="reihe galerie-reihe"><ol class="gk-liste">' + "".join(karten) + '</ol></div>'
                            '<div class="reihe-pfeile"><button class="rp" data-richtung="-1" aria-label="Zurück"></button><button class="rp" data-richtung="1" aria-label="Weiter"></button></div>'
                            f'<p class="galerie-fuss">Insgesamt {n_sims} Simulationen, jeweils direkt im zugehörigen Abschnitt.</p>')
    inhalt = inhalt.replace("<!--SKRIPT-RM-->", SKRIPT_RUECKMELDUNG)
    inhalt = inhalt.replace("<!--GESAMTSTAND-->", '<div class="gesamtstand"><div><p class="gs-titel">Fortschritt über alle Kapitel</p>'
                            f'<p class="gs-text">{len(alle_fragen)} Kontrollfragen und Aufgabenteile. Der Stand wird im Browser gespeichert, mit Anmeldung auf allen Geräten.</p></div>'
                            f'<div class="fortschritt gross" data-kapitel-fragen="{" ".join(alle_fragen)}"><div class="fb"><i></i></div><span class="ft"></span></div>'
                            '<a class="knopf primaer" href="einfuehrung.html">Weiterlernen</a></div>')
    inhalt = inhalt.replace("<!--INHALT-->", '<div class="reihe"><ol class="inhalt karten">\n' + "\n".join(eintraege) + "\n</ol></div>"
                            '<div class="reihe-pfeile"><button class="rp" data-richtung="-1" aria-label="Zurück"></button><button class="rp" data-richtung="1" aria-label="Weiter"></button></div>')
    return (kopf("Physik I: Klassische Mechanik und Thermodynamik",
                 "Ein Kurs zur klassischen Mechanik und Thermodynamik mit Herleitungen, Simulationen und Kontrollfragen.",
                 None)
            + '<main class="startseite">\n' + inhalt + "\n</main>\n" + FUSS)


KAP_NAME = {str(nr): name for _, nr, name, _ in KAPITEL} | {"M": "Mathematische Werkzeuge", "A": "Ausblick"}


FS_FELDER = [("bedeutung", "Bedeutung"), ("gilt", "Gültig"), ("einheit", "Einheiten"), ("grenz", "Grenzfälle"), ("folgt", "Zusammenhang")]


def _fs_slug(t: str) -> str:
    t = t.lower().translate(str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "é": "e"}))
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def formelsammlung() -> str:
    """Interaktive Formelsammlung aus seiten/formeln.txt.

    Gruppenkopf: ## Titel | Kap | slug#anker | kN/abbildung verh
    > Einleitungssatz der Gruppe
    Eintrag: [*]Name ;; LaTeX ;; Bemerkung ;; Schreibweise offizielle FS   (* = Kernformel)
    Zusatzzeilen (eingerückt): bedeutung:, gilt:, einheit:, grenz:, folgt:, herleitung: (Schritte mit ||),
    rechner: Symbol | Einheit | JS-Ausdruck | var:Label:Einheit:Wert, ...
    Verweise auf andere Formeln: [[Name]] oder [[Text|Name]].
    """
    gruppen, g, e = [], None, None
    for zeile in (SEITEN / "formeln.txt").read_text(encoding="utf-8").splitlines():
        if not zeile.strip() or (zeile.startswith("#") and not zeile.startswith("## ")):
            continue
        if zeile.startswith("## "):
            titel, kap, link, abb = [t.strip() for t in (zeile[3:].split("|") + ["", "", ""])[:4]]
            g = {"titel": titel, "kap": kap, "link": link, "abb": abb, "intro": "", "eintraege": []}
            gruppen.append(g); e = None
            continue
        if zeile.startswith("> "):
            g["intro"] = zeile[2:].strip(); continue
        m = re.match(r"\s+([a-z]+):\s*(.*)$", zeile)
        if m and e is not None:
            e["x"][m.group(1)] = m.group(2).strip(); continue
        teile = [t.strip() for t in re.split(r"\s*;;\s*", zeile)] + ["", "", ""]
        name, formel, bem, fs = teile[:4]
        kern = name.startswith("*")
        name = name.lstrip("*").strip()
        e = {"name": name, "formel": formel, "bem": bem, "fs": fs, "kern": kern, "x": {}, "gruppe": g}
        g["eintraege"].append(e)
    # Kennungen und Namensverzeichnis für Verweise
    namen, gesehen = {}, set()
    for g in gruppen:
        for e in g["eintraege"]:
            sid = "f-" + _fs_slug(e["name"])
            if sid in gesehen:
                sid += "-" + _fs_slug(g["titel"])[:14]
            gesehen.add(sid); e["id"] = sid
            namen.setdefault(e["name"].lower(), sid)

    def verweise(t: str) -> str:
        def r(m):
            text, ziel = (m.group(1).split("|") + [m.group(1)])[:2]
            sid = namen.get(ziel.strip().lower())
            if not sid:
                raise SystemExit(f"formeln.txt: Verweis [[{m.group(1)}]] unbekannt")
            return f'<a class="fs-link" href="#{sid}">{html.escape(text.strip())}</a>'
        return re.sub(r"\[\[([^\]]+)\]\]", r, t)

    nummer = {}
    for slug, nr, *_ in KAPITEL:
        for a, n, t in abschnitte((SEITEN / f"{slug}.html").read_text(encoding="utf-8")):
            nummer[f"{slug}#{a}"] = (n, t)
    filter_ = "".join(f'<button type="button" class="fs-chip" data-kap="{k}">{html.escape(("Kapitel " + k + " · ") if k.isdigit() else "")}{html.escape(KAP_NAME[k])}</button>'
                      for k in [str(n) for _, n, _, _ in KAPITEL if str(n).isdigit()] + ["M", "A"])
    teile, anzahl, kerne, dialoge, n_rechner = [], 0, [], [], 0
    for i, g in enumerate(gruppen):
        kap = g["kap"]
        marke = (f"Kapitel {kap} · {KAP_NAME[kap]}" if kap.isdigit() else KAP_NAME[kap])
        verweis = ""
        if g["link"] in nummer:
            n, t = nummer[g["link"]]
            verweis = f'<a class="fs-verweis" href="{g["link"].replace("#", ".html#")}">Im Kurs: {n} {html.escape(t)} <span aria-hidden="true">›</span></a>'
        elif kap == "A":
            verweis = '<span class="fs-verweis leer">Folgt mit den nächsten Vorlesungen</span>'
        bild = ""
        if g["abb"]:
            ab, verh = (g["abb"].split() + ["0.62"])[:2]
            bild = f'<figure class="abb fs-abb" data-abb="{ab}" data-verh="{verh}"></figure>'
        zeilen = []
        for e in g["eintraege"]:
            anzahl += 1
            x = e["x"]
            such = html.escape(re.sub(r"\\[a-zA-Z]+|[{}^_\\]", " ", f"{e['name']} {e['bem']} {g['titel']} {e['formel']} {x.get('bedeutung', '')}").lower(), quote=True)
            mehr = ""
            felder = "".join(f'<div class="fs-feld"><dt>{lab}</dt><dd>{verweise(x[k])}</dd></div>' for k, lab in FS_FELDER if k in x)
            knopf_h = ""
            if "herleitung" in x:
                did = f"fh-{e['id']}"
                schritte = "".join(f"<li>{verweise(s.strip())}</li>" for s in x["herleitung"].split("||"))
                dialoge.append(f'<dialog class="ki-dialog gz-dialog" id="{did}" aria-label="Herleitung {html.escape(e["name"])}"><div class="ki-dinnen">'
                               f'<button type="button" class="ki-zu" aria-label="Schliessen"></button><p class="ki-kat">Herleitung Schritt für Schritt</p>'
                               f'<h3 class="ki-dtitel">{html.escape(e["name"])}</h3><div class="ki-text"><div class="fs-dformel">$${e["formel"]}$$</div>'
                               f'<ol class="fs-schritte">{schritte}</ol></div></div></dialog>')
                knopf_h = f'<button type="button" class="fs-herl" data-dialog="{did}" aria-haspopup="dialog">Herleitung Schritt für Schritt <span aria-hidden="true">›</span></button>'
            rechner = ""
            if "rechner" in x:
                n_rechner += 1
                sym, einh, ausdr, vars_ = [t.strip() for t in x["rechner"].split("|")]
                eingaben = ""
                for v in vars_.split(","):
                    vn, vl, ve, vw = [t.strip() for t in v.split(":")]
                    eingaben += (f'<label class="fr-ein"><span class="fr-lab">\\({vl}\\)</span>'
                                 f'<input type="number" step="any" value="{vw}" data-var="{vn}" inputmode="decimal">'
                                 f'<span class="fr-einh">{html.escape(ve)}</span></label>')
                rechner = (f'<div class="fs-rechner" data-ausdruck="{html.escape(ausdr, quote=True)}"><p class="fr-kopf">Nachrechnen</p>'
                           f'<div class="fr-felder">{eingaben}</div><p class="fr-aus"><span class="fr-sym">\\({sym}\\) =</span> '
                           f'<output>–</output> <span class="fr-einh">{html.escape(einh)}</span></p></div>')
            if felder or knopf_h or rechner:
                mehr = (f'<div class="fs-mehr" id="{e["id"]}-mehr"><div class="fs-mehr-innen">'
                        + (f'<dl class="fs-felder">{felder}</dl>' if felder else "") + rechner + knopf_h + '</div></div>')
            bem = verweise(e["bem"]) + (f'<span class="fs-fs" title="Schreibweise der offiziellen Formelsammlung">Formelsammlung: {e["fs"]}</span>' if e["fs"] else "")
            auf = (f'<button type="button" class="fs-auf" aria-expanded="false" aria-controls="{e["id"]}-mehr">'
                   f'<span class="sr">Details zu {html.escape(e["name"])}</span></button>') if mehr else ""
            kz = '<span class="fs-kern-marke">Kernformel</span>' if e["kern"] else ""
            zeilen.append(f'<li class="fs-z{" kern" if e["kern"] else ""}{" hat-mehr" if mehr else ""}" id="{e["id"]}" data-such="{such}">'
                          f'<div class="fs-name">{kz}{html.escape(e["name"])}</div>'
                          f'<div class="fs-formel">$${e["formel"]}$$</div>'
                          f'<div class="fs-bem">{bem}</div>{auf}{mehr}</li>')
            if e["kern"]:
                kerne.append(f'<li data-kap="{kap}"><a href="#{e["id"]}"><span class="kf-name">{html.escape(e["name"])}</span>'
                             f'<span class="kf-formel">\\(\\displaystyle {e["formel"]}\\)</span><span class="kf-kap">{html.escape(marke)}</span></a></li>')
        teile.append(f'<section class="fs-gruppe" data-kap="{kap}" id="fs-{i + 1}"><div class="fs-kopf"><p class="fs-marke">{marke}</p>'
                     f'<h2>{html.escape(g["titel"])}</h2>' + (f'<p class="fs-intro">{verweise(g["intro"])}</p>' if g["intro"] else "")
                     + f'{bild}{verweis}</div><ol class="fs-liste">{"".join(zeilen)}</ol></section>')
    # Übersicht wie die Kapitelübersicht im Kapitelkopf: Gruppen je Kapitel, klickbar
    bloecke = {}
    for i, g in enumerate(gruppen):
        bloecke.setdefault(g["kap"], []).append(f'<li><a href="#fs-{i + 1}">{html.escape(g["titel"])}</a></li>')
    uebersicht = ('<nav class="kk-liste fs-uebersicht" aria-label="Übersicht der Formelsammlung"><div class="kk-titel">In dieser Formelsammlung</div><div class="fsu-raster">'
                  + "".join(f'<div class="fsu-kap"><p class="fsu-marke">{html.escape(("Kapitel " + k + " · ") if k.isdigit() else "")}{html.escape(KAP_NAME[k])}</p><ol>{"".join(v)}</ol></div>'
                            for k, v in sorted(bloecke.items(), key=lambda kv: ([str(n) for _, n, _, _ in KAPITEL] + ["A"]).index(kv[0])))
                  + '</div></nav>')
    inhalt = (f'<header class="fs-held"><p class="ein-kz">Physik I</p><h1>Formelsammlung</h1>'
              f'<p class="ein-text">{anzahl} Formeln aus Mechanik, Thermodynamik und Mathematik in der Notation dieses Kurses. '
              f'{len(kerne)} Kernformeln sind hervorgehoben. Ein Klick auf eine Formel zeigt Bedeutung, Gültigkeit, Einheiten und Zusammenhänge, '
              f'bei {n_rechner} Formeln auch einen Rechner zum Nachrechnen. Wo die offizielle Formelsammlung andere Symbole verwendet, steht deren Schreibweise daneben.</p></header>'
              + uebersicht +
              f'<section class="fs-kerne" aria-labelledby="kerne-titel"><h2 id="kerne-titel">Die Kernformeln</h2>'
              f'<p class="fs-kerne-text">Wer diese Gleichungen versteht und anwenden kann, hat das Gerüst des Kurses. Ein Klick springt zur Formel mit allen Details.</p>'
              f'<div class="reihe fs-kerne-reihe"><ol class="kf-liste">{"".join(kerne)}</ol></div>'
              '<div class="reihe-pfeile"><button class="rp" data-richtung="-1" aria-label="Zurück"></button>'
              '<button class="rp" data-richtung="1" aria-label="Weiter"></button></div></section>'
              '<div class="fs-steuerung"><label class="fs-suche"><span class="sr">Suchen</span>'
              '<input type="search" placeholder="Formel oder Begriff suchen, z. B. Steiner, Resonanz, Adiabate" autocomplete="off"></label>'
              f'<div class="fs-chips"><button type="button" class="fs-chip aktiv" data-kap="">Alle</button>{filter_}'
              '<button type="button" class="fs-nurkern" aria-pressed="false">Nur Kernformeln</button></div></div>'
              '<p class="fs-leer" hidden>Keine Formel gefunden.</p>' + "\n".join(teile) + "\n".join(dialoge))
    return (kopf("Formelsammlung · Physik I", "Formelsammlung zu Mechanik und Thermodynamik mit Erklärungen, Rechnern und Verweisen in den Kurs.", "formelsammlung")
            + '<main class="startseite formelseite">\n' + inhalt + "\n</main>\n" + FUSS)


# ---------- Nachbearbeitung aller Seiten ----------
UMGEBUNG = re.compile(r"\\begin\{(gathered|aligned|alignat|alignedat|align\*?|gather\*?|split|cases)\}(.*?)\\end\{\1\}", re.S)
ZEILENENDE = re.compile(r"\\\\(\[[^\]]*\])?")


def _zeilenabstand(html_: str) -> str:
    """Mehrzeilige Formeln luftiger: jeder Zeilenumbruch in gathered/aligned/... bekommt
    einen festen Zusatzabstand (Fälle etwas weniger)."""
    def umgebung(m):
        abstand = "[6pt]" if m.group(1) == "cases" else "[16pt]"
        return m.group(0).replace(m.group(2), ZEILENENDE.sub(lambda _z: "\\\\" + abstand, m.group(2)))
    return UMGEBUNG.sub(umgebung, html_)


ZF = re.compile(r'(<h2 id="zusammenfassung">.*?</h2>)\s*(?:<div class="tabrahmen">)?<table class="tabelle">\s*<thead>.*?</thead>\s*<tbody>(.*?)</tbody>\s*</table>(?:</div>)?', re.S)
ZF_ZEILE = re.compile(r"<tr><td>(.*?)</td><td>(.*?)</td></tr>", re.S)


def _zf_datei(slug: str) -> str | None:
    """Zusammenfassung aus seiten/zusammenfassung/<slug>.txt: Liste mit Formelspalte.
    Format: '=== Thema', dann Zeilen '$ LaTeX ;; Erläuterung' oder '- Text'."""
    pfad = WURZEL / "seiten" / "zusammenfassung" / f"{slug}.txt"
    if not pfad.exists():
        return None
    themen = []
    for zeile in pfad.read_text(encoding="utf-8").splitlines():
        zeile = zeile.strip()
        if not zeile:
            continue
        if zeile.startswith("==="):
            themen.append((zeile[3:].strip(), []))
        elif zeile.startswith("$"):
            formel, _, text = zeile[1:].partition(";;")
            themen[-1][1].append((formel.strip(), text.strip()))
        elif zeile.startswith("-"):
            themen[-1][1].append((None, zeile[1:].strip()))
    teile = []
    for k, (thema, eintraege) in enumerate(themen, 1):
        inhalt = "".join(
            (f'<div class="zf-eintrag"><div class="zf-f">$${formel}$$</div><p>{text}</p></div>' if formel
             else f'<div class="zf-eintrag nur-text"><p>{text}</p></div>')
            for formel, text in eintraege)
        teile.append(f'<li class="zf-zeile"><div class="zf-kopf"><span class="zf-nr">{k:02d}</span>'
                     f'<h3 class="zf-thema">{html.escape(thema)}</h3></div><div class="zf-inhalt">{inhalt}</div></li>')
    return '<ol class="zf-liste">' + "".join(teile) + "</ol>"


def _zusammenfassung(html_: str, slug: str | None = None) -> str:
    """Zusammenfassung am Kapitelende: aus der Textdatei als Liste, sonst Kartenraster statt Tabelle."""
    liste = _zf_datei(slug) if slug else None
    if liste:
        return ZF.sub(lambda m: m.group(1) + "\n" + liste, html_)
    def ersetzen(m):
        karten = "".join(
            f'<li class="zf-karte"><span class="zf-nr">{k:02d}</span><h3 class="zf-thema">{thema}</h3><p>{aussage}</p></li>'
            for k, (thema, aussage) in enumerate(ZF_ZEILE.findall(m.group(2)), 1))
        return m.group(1) + '\n<ol class="zf-raster">' + karten + "</ol>"
    return ZF.sub(ersetzen, html_)


def nachbearbeiten(html_: str, slug: str | None = None) -> str:
    return _zeilenabstand(_zusammenfassung(html_, slug))


def datenschutz() -> str:
    inhalt = """<article class="lesen schmal-seite">
<p class="kicker">Physik I</p><h1>Datenschutz</h1>
<p>Diese Website ist ein inoffizielles Lernangebot von Studierenden. Sie verwendet keine Cookies, keine Werbung und keine Tracker von Drittanbietern. Die Website selbst liegt bei GitHub Pages; die Auswertung und die freiwilligen Konten laufen über Cloudflare, die Daten liegen in einer Datenbank in der EU.</p>
<h2 id="ds-lokal">Lernfortschritt im Browser</h2>
<p>Beantwortete Fragen und gelöste Aufgaben werden im lokalen Speicher des Browsers abgelegt. Diese Daten verlassen das Gerät nur, wenn du dich anmeldest. Sie lassen sich über die Browsereinstellungen («Websitedaten löschen») entfernen.</p>
<h2 id="ds-statistik">Anonyme Nutzungsstatistik</h2>
<p>Um die Inhalte zu verbessern, wird ausgewertet, welche Teile der Website genutzt werden: aufgerufene Seiten, gelesene Abschnitte, bediente Simulationen, beantwortete Fragen (richtig oder falsch), geöffnete Erklärungen, Suchbegriffe der Formelsammlung, Aufrufe des Skripts sowie Verweildauer und Scrolltiefe.</p>
<ul>
<li>Gespeichert werden dazu eine zufällige Kennung, die nur für den aktuellen Browser-Tab gilt, das Land (aus der Verbindung abgeleitet), die Geräteklasse (Handy, Tablet, Computer) und die Browserfamilie.</li>
<li>Nicht gespeichert werden IP-Adressen, Namen, E-Mail-Adressen oder Kennungen, die über einen Besuch hinaus bestehen.</li>
<li>Die Rohdaten werden nach 400 Tagen gelöscht. Einsicht haben nur die Betreiber der Website.</li>
</ul>
<p>Zusätzlich zählt Cloudflare Web Analytics Seitenaufrufe ohne Cookies und ohne Fingerprinting.</p>
<h2 id="ds-konto">Freiwillige Anmeldung</h2>
<p>Wer im Forum schreiben oder den Fortschritt auf mehreren Geräten nutzen will, kann sich mit dem ETH-Login (SWITCH edu-ID) anmelden; im Forum schreiben ist nur damit möglich. Für den Fortschritt allein geht auch ein Google-Konto. Googles Anmeldedienst wird erst geladen, wenn du die Anmeldung öffnest; beim ETH-Login wirst du zur Anmeldeseite von SWITCH weitergeleitet. Gespeichert werden nur die anonyme Kennung, die Google bzw. SWITCH für diese Website ausgibt, die Liste der gelösten Fragen, die Einstellungen und der Zeitpunkt der letzten Nutzung. E-Mail-Adresse, Name und Profilbild werden nicht gespeichert. Die Anmeldung bleibt in diesem Browser bestehen, bis du dich abmeldest oder die Website ein Jahr lang nicht nutzt.</p>
<p>In den Einstellungen lässt sich das Konto samt gespeichertem Fortschritt und Einstellungen jederzeit vollständig löschen.</p>
<h2 id="ds-einstellungen">Einstellungen</h2>
<p>Einstellungen wie Design, Schriftgrösse oder Wiedergabetempo werden im Browser gespeichert, mit Anmeldung zusätzlich beim Konto. Die anonyme Nutzungsstatistik lässt sich in den Einstellungen abschalten; dann sendet der Browser keine Nutzungsdaten mehr, auch nicht an Cloudflare Web Analytics.</p>
<h2 id="ds-forum">Forum</h2>
<p>Beiträge im Forum sind öffentlich lesbar. Schreiben, bewerten und melden ist nur mit Anmeldung möglich. Im Forum erscheint nie dein Name, sondern ein automatisch erzeugter Name wie «Ruhiges Pendel 42» oder ein selbst gewählter Benutzername. Verwende dafür nicht deinen echten Namen. Einen eigenen Namen kannst du einmal pro Woche ändern; er erscheint auch bei deinen bisherigen Beiträgen. Unpassende Namen können Admins durch einen zufälligen ersetzen. Vor dem ersten Beitrag bestätigst du einmal die Forenregeln; gespeichert wird der Zeitpunkt. Gespeichert werden ausserdem Text, Zeitpunkt, Thema und die Zuordnung zum Konto, damit du eigene Beiträge löschen kannst und Missbrauch unterbunden werden kann. Wird das Konto gelöscht, bleiben Beiträge unter dem erzeugten Namen stehen, die Zuordnung zum Konto wird entfernt.</p>
<h2 id="ds-rueckmeldung">Rückmeldungen</h2>
<p>Über das Rückmeldeformular gesendete Texte werden ohne Namen als Eintrag in einem GitHub-Repository gespeichert, damit sie bearbeitet werden können. Eine markierte Stelle (der ausgewählte Text und, falls gewählt, ein Bildausschnitt der Abbildung oder Skriptseite) wird mit der Meldung übermittelt; der Bildausschnitt wird dafür beim Rückmeldedienst gespeichert. Bitte keine persönlichen Angaben in den Text schreiben.</p>
</article>"""
    return (kopf("Datenschutz · Physik I", "Welche Daten die Website Physik I speichert und wofür.", None)
            + '<main class="startseite textseite">\n' + inhalt + "\n</main>\n" + FUSS)


def forum() -> str:
    inhalt = """<div class="fo" id="forum">
<header class="fo-kopf"><div><p class="kicker">Physik I</p><h1>Forum</h1></div>
<div class="fo-kopf-knoepfe"><button type="button" class="knopf leise fo-regeln-knopf" data-dialog="fo-regeln" aria-haspopup="dialog"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 9v4.5M10 6.4v.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>Forenregeln</button><button type="button" class="knopf primaer fo-neu-knopf" data-dialog="fo-neu" aria-haspopup="dialog">Neue Diskussion</button></div></header>
<div class="fo-raster">
<aside class="fo-seite"><p class="fo-seitentitel">Themen</p><ul class="fo-kategorien"></ul>
</aside>
<section class="fo-haupt">
<div class="fo-listenansicht">
<div class="fo-leiste"><h2 class="fo-titel-kat">Alle Themen</h2>
<form class="fo-suche" role="search"><input type="search" name="q" placeholder="Suchen" aria-label="Forum durchsuchen"></form></div>
<p class="fo-beschreibung" hidden></p>
<p class="fo-ich"></p>
<ul class="fo-bereiche" hidden></ul>
<div class="fo-sort" role="group" aria-label="Sortierung"><button type="button" data-sort="aktiv" class="aktiv">Aktiv</button><button type="button" data-sort="neu">Neu</button><button type="button" data-sort="top">Hilfreich</button><button type="button" data-sort="offen">Unbeantwortet</button></div>
<h3 class="fo-listentitel"></h3>
<ul class="fo-liste"></ul>
</div>
<div class="fo-thema"></div>
</section></div>
</div>
<dialog class="ki-dialog fo-dialog" id="fo-neu" aria-label="Neue Diskussion"><div class="ki-dinnen">
<button type="button" class="ki-zu" aria-label="Schliessen"></button>
<p class="ki-kat">Forum</p><h3 class="ki-dtitel">Neue Diskussion</h3><div class="fo-neu-inhalt"></div></div></dialog>
<dialog class="ki-dialog fo-dialog" id="fo-regeln" aria-label="Forenregeln"><div class="ki-dinnen">
<button type="button" class="ki-zu" aria-label="Schliessen"></button>
<p class="ki-kat">Forum</p><h3 class="ki-dtitel">Forenregeln</h3><div class="fo-regeln"><ol>
<li><b>Respekt.</b> Sachlich und respektvoll bleiben, auch bei Meinungsverschiedenheiten. Keine Beleidigungen, Drohungen, Belästigung oder Mobbing. Keine Diskriminierung wegen Herkunft, Geschlecht, Religion, Behinderung, sexueller Orientierung oder anderer Merkmale.</li>
<li><b>Privatsphäre.</b> Keine persönlichen Daten, weder eigene noch fremde: keine echten Namen, Adressen, Telefonnummern, Matrikelnummern, Fotos oder Profile in sozialen Netzwerken. Keine Beiträge über erkennbare Personen, die diese blossstellen.</li>
<li><b>Ehrliche Identität.</b> Keine falschen Rollen oder Titel. Niemand gibt sich als Admin, Dozentin oder Dozent, Assistenz, Hochschule oder als eine andere Person aus. Benutzernamen dürfen weder den eigenen noch den echten Namen einer anderen Person enthalten, auch nicht abgewandelt; Namen, die wie ein Vor- und Nachname aussehen, sind nicht erlaubt. Echte Rollen erscheinen als Abzeichen neben dem Namen. Wer sich als andere Person ausgibt, wird gesperrt.</li>
<li><b>Redlichkeit.</b> Keine Hilfe bei Unredlichkeit: Aufgaben laufender Prüfungen oder benoteter Abgaben werden weder geteilt noch gelöst.</li>
<li><b>Recht und Urheberrecht.</b> Nichts Rechtswidriges. Keine geschützten Unterlagen wie Bücher, Folien oder fremde Lösungen ohne Erlaubnis hochladen oder verlinken.</li>
<li><b>Bezug zum Kurs.</b> Beim Gegenstand bleiben: Physik, der Stoff dieser Website, die Vorlesung und das Studium. Keine Werbung, kein Spam und keine anstössigen, gewaltverherrlichenden oder pornografischen Inhalte.</li>
<li><b>Moderation.</b> Admins können Beiträge löschen, Namen zurücksetzen und Konten sperren. Fragen zu solchen Entscheiden bitte über «Rückmeldung geben», nicht im Forum.</li>
</ol><p>Verstösse führen zur Löschung von Beiträgen und können eine Sperre des Kontos nach sich ziehen. Regelverstösse lassen sich mit «Melden» anzeigen; nach mehreren Meldungen wird ein Beitrag bis zur Überprüfung durch die Admins ausgeblendet.</p><p>Fehler und Vorschläge zu Website oder Skript bitte über die Rückmelde-Knöpfe senden, damit sie direkt bei der Überarbeitung landen.</p></div></div></dialog>
<script type="module" src="assets/forum.js"></script>"""
    return (kopf("Forum · Physik I", "Fragen und Diskussionen zu Mechanik, Thermodynamik und zur Vorlesung.", "forum")
            + '<main class="fo-seite-haupt">\n' + inhalt + "\n</main>\n" + FUSS)


def verwaltung() -> str:
    inhalt = """<div class="vw" id="vw">
<header class="vw-kopf"><div><p class="kicker">Physik I</p><h1>Verwaltung</h1></div>
<div class="vw-steuer" hidden><div class="vw-seg" role="group" aria-label="Zeitraum">
<button type="button" data-tage="1">24 h</button><button type="button" data-tage="7">7 Tage</button><button type="button" data-tage="30" class="aktiv">30 Tage</button><button type="button" data-tage="90">90 Tage</button><button type="button" data-tage="365">1 Jahr</button></div>
<button type="button" class="knopf vw-neu">Aktualisieren</button></div></header>
<nav class="vw-reiter" hidden><button type="button" class="aktiv" data-reiter="statistik">Statistik</button><button type="button" data-reiter="meldungen">Rückmeldungen und Issues</button><button type="button" data-reiter="forum">Forum</button><button type="button" data-reiter="admins">Admins</button><button type="button" data-reiter="sichtbarkeit">Sichtbarkeit</button></nav>
<div class="vw-zugang" hidden></div>
<div class="vw-statistik" data-teil="statistik"></div>
<div class="vw-meldungen" data-teil="meldungen" hidden></div>
<div class="vw-forum" data-teil="forum" hidden></div>
<div class="vw-admins" data-teil="admins" hidden></div>
<div class="vw-sichtbarkeit" data-teil="sichtbarkeit" hidden></div>
</div>
<script type="module" src="assets/verwaltung.js"></script>"""
    k = kopf("Verwaltung · Physik I", "Verwaltung", None).replace('<meta name="description"', '<meta name="robots" content="noindex, nofollow">\n<meta name="description"', 1)
    return k + '<main class="vw-seite">\n' + inhalt + "\n</main>\n" + FUSS


# Vorab im <head> der Skript-Seite, noch vor dem CSS (das sonst Inline-Skripte blockiert): Worker starten,
# Stand abfragen, zwischengespeichertes PDF suchen, PDF.js und Titelseite vorladen; alles parallel.
SKRIPT_VORAB = (
    '<script>(function(){var v=window.svVorab={};'
    'try{v.worker=new Worker("assets/pdfjs/pdf.worker.min.mjs",{type:"module"})}catch(e){}'
    'v.stand=fetch("skript/stand.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).catch(function(){return null});'
    'v.pdf=v.stand.then(function(s){if(!s||!s.version||!window.caches)return null;'
    'return caches.open("p1-skript").then(function(c){return c.match("skript/Physik1_Skript.pdf?v="+s.version)}).then(function(r){return r?r.arrayBuffer():null})}).catch(function(){return null});'
    'if(/seite=/.test(location.hash))document.documentElement.classList.add("sv-ohne-vorschau")})();</script>'
    '<link rel="modulepreload" href="assets/pdfjs/pdf.min.mjs">'
    '<link rel="preload" href="skript/titelseite.jpg" as="image">'
)


def skriptseite() -> str:
    """Skript-Viewer: das Skript-PDF mit PDF.js, Fehlerstellen per Auswahl oder Rahmen melden (assets/skript.js)."""
    pfeil = lambda d: f'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="{d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    inhalt = (
        '<div class="sv" data-pdf="skript/Physik1_Skript.pdf">'
        '<div class="sv-leiste"><div class="sv-leiste-innen">'
        '<button type="button" class="sv-knopf sv-inhalt-knopf" aria-expanded="false" aria-controls="sv-toc">'
        + pfeil("M4 5.5h12M4 10h12M4 14.5h8") + '<span>Inhalt</span></button>'
        '<div class="sv-seitenwahl"><button type="button" class="sv-knopf sv-zurueck" aria-label="Vorherige Seite">' + pfeil("M12 5l-5 5 5 5") + '</button>'
        '<label><span class="sv-vh">Seite</span><input class="sv-seite" type="number" min="1" value="1" inputmode="numeric" aria-label="Seite"></label>'
        '<span class="sv-von">/ <span class="sv-anzahl">–</span></span>'
        '<button type="button" class="sv-knopf sv-vor" aria-label="Nächste Seite">' + pfeil("M8 5l5 5-5 5") + '</button></div>'
        '<div class="sv-zoom"><button type="button" class="sv-knopf sv-kleiner" aria-label="Verkleinern">' + pfeil("M5 10h10") + '</button>'
        '<button type="button" class="sv-zoomwert" title="Ganze Seite anzeigen">100 %</button>'
        '<button type="button" class="sv-knopf sv-groesser" aria-label="Vergrössern">' + pfeil("M5 10h10M10 5v10") + '</button>'
        '<button type="button" class="sv-knopf sv-vollbild" aria-label="Vollbild" title="Vollbild" aria-pressed="false">'
        + pfeil("M3.5 7.5v-4h4M12.5 3.5h4v4M16.5 12.5v4h-4M7.5 16.5h-4v-4") + '</button></div>'
        '<div class="sv-rechts">'
        '<button type="button" class="knopf primaer sv-markieren sk-rm-oeffnen skrm-nur" data-dialog="rueckmeldung-skript" aria-haspopup="dialog">'
        '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 7V4.5a1 1 0 0 1 1-1H7M13 3.5h2.5a1 1 0 0 1 1 1V7M16.5 13v2.5a1 1 0 0 1-1 1H13M7 16.5H4.5a1 1 0 0 1-1-1V13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
        '<span class="sv-lang">Fehler markieren</span><span class="sv-kurz">Markieren</span></button>'
        '<a class="knopf sv-laden sk-pdf" href="skript/Physik1_Skript.pdf" download="Physik1_Skript.pdf" aria-label="PDF herunterladen">'
        + pfeil("M10 3.5v9M6 9l4 4 4-4M4 16.5h12") + '<span>PDF</span></a></div>'
        '</div></div>'
        '<div class="sv-rumpf"><nav class="sv-toc" id="sv-toc" aria-label="Inhalt des Skripts" hidden></nav>'
        '<div class="sv-spalte"><p class="sv-tipp skrm-nur">Fehler gefunden? Text auswählen und «Fehler melden» wählen, oder mit «Fehler markieren» einen Rahmen um die Stelle ziehen.</p>'
        '<p class="sv-laedt" role="status">Skript wird geladen …</p><div class="sv-vorschau" aria-hidden="true"></div>'
        '<div class="sv-seiten" aria-label="Seiten des Skripts"></div></div></div>'
        '</div>'
        '<script type="module" src="assets/skript.js"></script>'
    )
    k = kopf("Skript · Physik I", "Das Skript zur Vorlesung Physik I im Browser lesen, mit Inhaltsverzeichnis und Fehlermeldung direkt an der Stelle.", "skript")
    k = k.replace('<link rel="stylesheet"', SKRIPT_VORAB + '\n<link rel="stylesheet"', 1)
    return (k
            + '<main class="sv-haupt">\n' + inhalt + "\n</main>\n" + SKRIPT_RUECKMELDUNG + FUSS)


def fragen_index() -> None:
    """assets/fragen.json: Kennung → [Seite, Abschnitt, Kurztext] für die Verwaltung."""
    import json
    aus = {}
    weg = lambda t: re.sub(r" ([.,;:?!])", r"\1", re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))).strip()
    for slug, *_r in KAPITEL:
        s = (WURZEL / f"{slug}.html").read_text(encoding="utf-8")
        for m in re.finditer(r'<div class="(mc[^"]*|zahl)" data-id="([^"]+)"([^>]*)>', s):
            vor = s[:m.start()]
            h2 = re.findall(r'<h2 id="[^"]*"[^>]*>(.*?)</h2>', vor, re.S)
            abschnitt = weg(h2[-1]) if h2 else ""
            if m.group(1).startswith("mc"):
                f = re.search(r'<p class="f">(.*?)</p>', s[m.end():m.end() + 3000], re.S)
                text = weg(f.group(1)) if f else ""
            else:
                ue = vor.rfind('class="uebung')
                t = re.search(r'<h3[^>]*>(.*?)</h3>', s[ue:m.start()], re.S) if ue > 0 and m.group(2).startswith("ue") else None
                titel = re.search(r'data-titel="([^"]*)"', m.group(3))
                f = re.search(r'<p class="f">(.*?)</p>', s[m.end():m.end() + 2000], re.S)
                text = " · ".join(x for x in [weg(t.group(1)) if t else "", titel.group(1) if titel else "", "" if t else (weg(f.group(1)) if f else "")] if x)
            aus[m.group(2)] = [slug, abschnitt, text[:160]]
    (WURZEL / "assets" / "fragen.json").write_text(json.dumps(aus, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main() -> None:
    (WURZEL / "index.html").write_text(nachbearbeiten(startseite()), encoding="utf-8")
    for i, (slug, *_r) in enumerate(KAPITEL):
        (WURZEL / f"{slug}.html").write_text(nachbearbeiten(kapitelseite(i), slug), encoding="utf-8")
    (WURZEL / "formelsammlung.html").write_text(nachbearbeiten(formelsammlung()), encoding="utf-8")
    (WURZEL / "datenschutz.html").write_text(datenschutz(), encoding="utf-8")
    (WURZEL / "verwaltung.html").write_text(verwaltung(), encoding="utf-8")
    (WURZEL / "forum.html").write_text(forum(), encoding="utf-8")
    (WURZEL / "skript.html").write_text(skriptseite(), encoding="utf-8")
    fragen_index()
    versionieren()
    suchmaschinen()


def versionieren() -> None:
    """Hängt an eingebundene Assets ?v=<Inhaltshash>, damit Browser nach Änderungen die neue Fassung laden."""
    import hashlib
    h = lambda n: hashlib.sha1((WURZEL / "assets" / n).read_bytes()).hexdigest()[:8]
    # verwaltung.js importiert konto.js: gleiche Version, sonst zwei Modul-Instanzen
    for imp in ("verwaltung.js", "einstellungen.js", "forum.js"):
        vw = WURZEL / "assets" / imp
        vw.write_text(re.sub(r'from "\./konto\.js(\?v=\w+)?"', f'from "./konto.js?v={h("konto.js")}"', vw.read_text(encoding="utf-8")), encoding="utf-8")
    namen = ["style.css", "main.js", "statistik.js", "konto.js", "einstellungen.js", "verwaltung.js", "forum.js", "sperre.js", "markieren.js", "skript.js"]
    for datei in WURZEL.glob("*.html"):
        t = datei.read_text(encoding="utf-8")
        for n in namen:
            t = re.sub(rf'"assets/{re.escape(n)}(\?v=\w+)?"', f'"assets/{n}?v={h(n)}"', t)
        datei.write_text(t, encoding="utf-8")
    print("Seiten erzeugt:", 3 + len(KAPITEL))


# Google Search Console: Inhalt des Bestätigungs-Meta-Tags (google-site-verification); leer = kein Tag
GOOGLE_VERIFIZIERUNG = "i-w_l8L_cIWWIxr3J39rGw0EtbZfXJ_UXB7mqMzVtdE"
BASIS = "https://physik1.github.io/"


def suchmaschinen() -> None:
    """Kanonische Adresse und Vorschau-Angaben in jede öffentliche Seite, dazu sitemap.xml und robots.txt."""
    import datetime
    import subprocess
    seiten = []
    for datei in sorted(WURZEL.glob("*.html")):
        t = datei.read_text(encoding="utf-8")
        t = re.sub(r'\n<link rel="canonical"[^>]*>|\n<meta property="og:[^>]*>|\n<meta name="google-site-verification"[^>]*>', "", t)
        if "noindex" in t:
            datei.write_text(t, encoding="utf-8")
            continue
        url = BASIS + ("" if datei.name == "index.html" else datei.name)
        titel = html.unescape(re.search(r"<title>(.*?)</title>", t).group(1))
        beschr = html.unescape((re.search(r'<meta name="description" content="([^"]*)"', t) or [None, ""])[1])
        zusatz = (f'\n<link rel="canonical" href="{url}">'
                  f'\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="Physik I">'
                  f'\n<meta property="og:title" content="{html.escape(titel)}">\n<meta property="og:description" content="{html.escape(beschr)}">'
                  f'\n<meta property="og:url" content="{url}">\n<meta property="og:locale" content="de_CH">')
        if GOOGLE_VERIFIZIERUNG and datei.name == "index.html":
            zusatz += f'\n<meta name="google-site-verification" content="{GOOGLE_VERIFIZIERUNG}">'
        t = re.sub(r'(<meta name="description" content="[^"]*">)', lambda m: m.group(1) + zusatz, t, count=1)
        datei.write_text(t, encoding="utf-8")
        quellen = ["seiten/" + datei.name, "werkzeuge/bauen.py"]
        try:
            stand = subprocess.run(["git", "log", "-1", "--format=%cs", "--", *quellen], cwd=WURZEL, capture_output=True, text=True).stdout.strip()
        except OSError:
            stand = ""
        seiten.append((url, stand or datetime.date.today().isoformat(), "1.0" if datei.name == "index.html" else "0.8"))
    zeilen = "".join(f"  <url><loc>{u}</loc><lastmod>{d}</lastmod><priority>{p}</priority></url>\n" for u, d, p in seiten)
    (WURZEL / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + zeilen + "</urlset>\n", encoding="utf-8")
    (WURZEL / "robots.txt").write_text("User-agent: *\nAllow: /\nDisallow: /verwaltung.html\n\nSitemap: " + BASIS + "sitemap.xml\n", encoding="utf-8")


if __name__ == "__main__":
    main()
