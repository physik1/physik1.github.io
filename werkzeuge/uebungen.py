"""Übungsaufgaben aus einer schlanken Textform in HTML übersetzen.

Format einer Datei seiten/uebungen/<kapitel>.txt:

    === Titel der Aufgabe
    ziel: Worum es geht (optional)
    Aufgabentext, beliebig viele Absätze (HTML und \\( \\) erlaubt).
    abb: k3/name 0.6            (optional, gezeichnete Abbildung)
    --- Frage zu Teil (a)
    tipp: erster Hinweis
    tipp: zweiter, konkreterer Hinweis
    zahl: 27.8 | m | 0.02      (optional: Wert | Einheit | relative Toleranz)
    loesung:
    Schritt | Text des Schritts
    Text ohne Schrittbezeichnung
    $$ Formel $$

Teile werden automatisch (a), (b), … benannt.
"""
from __future__ import annotations

import html
import re
from pathlib import Path


def _absaetze(zeilen: list[str]) -> str:
    out, puffer = [], []

    def leeren():
        if puffer:
            out.append("<p>" + " ".join(puffer) + "</p>")
            puffer.clear()

    for z in zeilen:
        s = z.strip()
        if not s:
            leeren()
        elif s.startswith("$$") or s.startswith("<"):
            leeren()
            out.append(s)
        else:
            puffer.append(s)
    leeren()
    return "\n".join(out)


def _loesung(zeilen: list[str]) -> str:
    out = []
    for z in zeilen:
        s = z.strip()
        if not s:
            continue
        if s.startswith("$$") or s.startswith("<"):
            out.append(s)
        elif " | " in s and len(s.split(" | ", 1)[0]) < 28:
            k, t = s.split(" | ", 1)
            out.append(f'<p><span class="schritt">{html.escape(k)}</span>{t}</p>')
        else:
            out.append(f"<p>{s}</p>")
    return "\n".join(out)


def uebersetzen(text: str, kap: int) -> str:
    teile_html = []
    aufgaben = [a for a in re.split(r"^=== ", text, flags=re.M) if a.strip()]
    for n, a in enumerate(aufgaben, 1):
        titel, _, rest = a.partition("\n")
        bloecke = re.split(r"^--- ", rest, flags=re.M)
        kopf, teile = bloecke[0], bloecke[1:]
        ziel = ""
        abb = ""
        zeilen = []
        for z in kopf.split("\n"):
            if z.startswith("ziel:"):
                ziel = z[5:].strip()
            elif z.startswith("abb:"):
                spec, _, text = z[4:].partition("|")
                name, verh = spec.split()
                abb = f'<figure class="abb im" data-abb="{name}" data-verh="{verh}"><figcaption>{text.strip()}</figcaption></figure>'
            else:
                zeilen.append(z)
        h = [f'<section class="uebung" id="ue-{kap}-{n}">',
             f'<h3><span class="nr">Aufgabe {f"{kap}." if str(kap).isdigit() else ""}{n}</span>{titel.strip()}</h3>']
        if ziel:
            h.append(f'<p class="ziel">{ziel}</p>')
        h.append(_absaetze(zeilen))
        if abb:
            h.append(abb)
        for i, t in enumerate(teile):
            b = "abcdefghij"[i]
            frage, _, koerper = t.partition("\n")
            tipps, zahl, loes, modus, weitere, wahl = [], None, [], None, [], []
            for z in koerper.split("\n"):
                if z.startswith("tipp:"):
                    tipps.append(z[5:].strip()); modus = None
                elif z.startswith("zahl:"):
                    zahl = [x.strip() for x in z[5:].split("|")]; modus = None
                elif z.startswith("wahl:"):
                    wahl.append(z[5:].strip()); modus = None
                elif z.startswith("loesung:"):
                    modus = "l"
                elif modus == "l":
                    loes.append(z)
                elif z.strip():
                    weitere.append(z)
            teil = [f'<div class="teil">', f'<p class="teilfrage"><b>({b})</b> {frage.strip()}</p>']
            if weitere:
                teil.append(_absaetze(weitere))
            for k, tp in enumerate(tipps, 1):
                teil.append(f'<details class="tipp"><summary>Hinweis {k}</summary><div class="inhalt"><p>{tp}</p></div></details>')
            if wahl:
                li = []
                for w in wahl:
                    if w.startswith("*"):
                        li.append(f"<li data-richtig>{w[1:].strip()}</li>")
                    else:
                        t0, _, hw = w.partition(" || ")
                        li.append(f'<li data-hinweis="{html.escape(hw.strip())}">{t0.strip()}</li>' if hw else f"<li>{t0.strip()}</li>")
                teil.append(f'<div class="mc" data-id="ue{kap}-{n}{b}" data-titel="Auswahl ({b})"><ul>' + "".join(li) + f'</ul><div class="erklaerung">{_loesung(loes)}</div></div>')
            elif zahl:
                wert, einheit = zahl[0], (zahl[1] if len(zahl) > 1 else "")
                tol = zahl[2] if len(zahl) > 2 else "0.02"
                teil.append(f'<div class="zahl" data-id="ue{kap}-{n}{b}" data-wert="{wert}" data-tol="{tol}" data-einheit="{html.escape(einheit)}" data-titel="Ergebnis ({b})">'
                            f'<div class="erklaerung">{_loesung(loes)}</div></div>')
            elif loes:
                teil.append(f'<details class="loesung"><summary>Lösungsweg ({b})</summary><div class="inhalt">{_loesung(loes)}</div></details>')
            teil.append("</div>")
            h.append("\n".join(teil))
        h.append("</section>")
        teile_html.append("\n".join(h))
    return "\n\n".join(teile_html)


def einsetzen(inhalt: str, kap: int, ordner: Path) -> str:
    datei = ordner / f"k{kap}.txt"
    if "<!--UEBUNGEN-->" not in inhalt or not datei.exists():
        return inhalt
    return inhalt.replace("<!--UEBUNGEN-->", uebersetzen(datei.read_text(encoding="utf-8"), kap))
