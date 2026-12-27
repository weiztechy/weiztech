# WeizTech – neue Website

Reines HTML, CSS und JavaScript. Kein Build-Schritt, kein eigener Server. Das Anfrageformular öffnet WhatsApp oder das E-Mail-Programm mit der fertigen Nachricht.

**Ansehen:** `node server.mjs`, dann http://localhost:5188 öffnen. (Ein Doppelklick auf index.html reicht nicht, die 3D-Dateien brauchen einen Server.)

**Häufige Änderungen** stehen alle in `config.js`: Telefonnummern, E-Mail, WhatsApp, Preise, befristete Aktion (`promo`), der Anfrage-Versand per E-Mail (`mailKey`, Schlüssel von web3forms.com; leer = WhatsApp oder E-Mail-Programm) und ein echtes Teamfoto (`teamPhoto`).

| Was | Wo |
| --- | --- |
| Texte | `index.html`, `unternehmen.html`, `impressum.html`, `datenschutz.html` |
| Farben und Gestaltung | `css/site.css` (Farben ganz oben), Farben der 3D-Szene in `js/world/world.js` (`COLORS`) |
| Kabelzeichnungen | `js/world/shapes.js`, jede Zeichnung ist eine einzige Linie |
| Scroll-Längen und Textwechsel | `js/story.js` |
| Preisschätzung, Formular | `js/site.js` |
| Alle Szenen nebeneinander prüfen | `/tools/film.html`, in der Konsole `sheet([0, 1, 1.9, 7.9])` |

**Veröffentlichen:** Den Inhalt dieses Ordners in das GitHub-Pages-Repository legen. Die Datei `CNAME`, die dort liegt, muss bleiben. `tools/`, `server.mjs` und diese Datei werden online nicht gebraucht.
