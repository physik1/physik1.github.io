# Anleitung für KI-Agenten (Codex, ChatGPT, Claude u. a.)

Verbindlich ist [CLAUDE.md](CLAUDE.md). Die Datei heisst nach einem der
Werkzeuge, gilt aber unverändert für **jeden** KI-Agenten, der in diesem
Repository arbeitet. Vor der ersten Änderung vollständig lesen. Fachliche
Regeln (Notation, Didaktik) stehen in der `CLAUDE.md` des Skript-Repositorys
`physik1/Physik-Skript-HS26-Mitschrift`.

Kurz das Wichtigste:

- Vor jeder Änderung den neusten Stand von `main` holen (der Skript-Workflow
  committet selbst in `skript/`). Änderungen gehen direkt auf `main`; erlaubt
  die Umgebung nur Pull Requests, einen Pull Request gegen `main` öffnen.
  Nie force-pushen.
- Pull Requests übernimmt der Workflow `automerge.yml` automatisch: Er baut
  die Seiten, prüft die JS-Syntax und führt per Squash in `main` zusammen;
  Pages und gegebenenfalls der Worker werden danach aktualisiert. Bei einem
  Fehler bleibt der Pull Request offen. Label `nicht-mergen` verhindert die
  Übernahme.
- Inhalte in `seiten/` und den Kurzformaten bearbeiten, danach
  `python3 werkzeuge/bauen.py` ausführen und die erzeugten Seiten mitcommitten.
- Neue Übungen immer ans Ende der jeweiligen Datei (IDs hängen an der
  Reihenfolge).
- Keine Schlüssel, Tokens oder Mitschriften ins Repository. Änderungen am
  Worker (`werkzeuge/rueckmeldung-worker.js`) werden beim Push automatisch
  hochgeladen; vorher Syntax prüfen.
- Deutsch mit Schweizer Rechtschreibung, sachliche Texte, keine
  Alltagsanalogien.
- Versionsverlauf: Jede Änderung ist ein Commit mit verständlichem deutschem
  Titel. Zurücknehmen nur mit `git revert` bzw. dem «Revert»-Knopf im
  übernommenen Pull Request, nie mit `git reset` oder force-push (Details im
  Abschnitt «Versionsverlauf und Rückgängigmachen» der CLAUDE.md).

Wechselt man das Werkzeug (z. B. von Codex zu Claude oder umgekehrt), gilt
alles unverändert: Claude liest CLAUDE.md, andere Agenten diese Datei.
