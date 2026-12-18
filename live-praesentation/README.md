# Live-Präsentation mit QR-Code-Abstimmung

Präsentation im Browser (reveal.js). Das Publikum scannt einen QR-Code, antwortet am Handy, und die Ergebnisse erscheinen sofort auf der Folie.

## Aufbau

```
Beamer (Browser)  ──┐                       ┌── Handy 1 (/vote)
                    ├── WebSocket ── Server ┤── Handy 2 (/vote)
  steuert Folien    │   (Socket.IO) Node.js └── Handy …
  zeigt Ergebnisse ─┘
```

| Datei | Zweck |
|---|---|
| `server.js` | Node.js-Server: liefert die Seiten aus, nimmt Antworten an, schickt Ergebnisse live an den Beamer |
| `questions.js` | Eure Fragen (Auswahl oder Freitext) |
| `public/index.html` | Die Folien (reveal.js). Folien mit `data-question="…"` sind interaktiv |
| `public/presenter.js` | Beamer-Logik: Folienwechsel öffnet die passende Frage, Ergebnisse werden gezeichnet |
| `public/vote.html` + `vote.js` | Die Handy-Seite |

## Schritt 1: Lokal starten

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.

```bash
npm install
npm start
```

Dann im Browser `http://localhost:3000/?key=geheim` öffnen. Pfeiltasten wechseln die Folien.

## Schritt 2: Mit dem Handy testen (gleiches WLAN)

`localhost` kennt das Handy nicht. Deshalb:

1. Die IP-Adresse eures Laptops herausfinden (Windows: `ipconfig`, Mac/Linux: `ifconfig` oder `ip a`), z. B. `192.168.0.42`.
2. Die Präsentation über diese Adresse öffnen: `http://192.168.0.42:3000/?key=geheim`
3. Der QR-Code zeigt jetzt auf diese Adresse. Scannen, abstimmen, Balken wachsen sehen.

Im Uni-WLAN (eduroam) funktioniert das oft nicht, weil Geräte sich dort nicht gegenseitig erreichen. Dafür ist das Hosting da.

## Schritt 3: Eigene Folien und Fragen

- Frage in `questions.js` anlegen, z. B. `{ id: 'q3', type: 'choice', text: '…', options: ['A', 'B'] }`
- In `public/index.html` eine Folie hinzufügen: einen der vorhandenen `<section data-question="q1">`-Blöcke kopieren und die id ändern.
- Normale Folien sind ganz normales reveal.js-HTML (Doku: https://revealjs.com).

## Schritt 4: Code auf GitHub

1. Auf github.com ein neues Repository anlegen (darf privat sein).
2. Im Projektordner:
   ```bash
   git init
   git add .
   git commit -m "Live-Präsentation"
   git branch -M main
   git remote add origin https://github.com/EUER-NAME/live-praesentation.git
   git push -u origin main
   ```
   `node_modules` wird durch `.gitignore` nicht hochgeladen. Das ist richtig so.

## Schritt 5: Hosten auf Render (kostenlos)

1. Auf https://render.com mit dem GitHub-Account anmelden.
2. **New → Web Service** → euer Repository auswählen.
3. Einstellungen:
   - Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
4. Unter **Environment Variables** hinzufügen:
   - `PRESENTER_KEY` = ein eigenes Passwort (nicht „geheim“!)
5. **Create Web Service**. Nach 1–3 Minuten bekommt ihr eine Adresse wie `https://live-praesentation-xyz.onrender.com`.
6. Präsentation öffnen: `https://live-praesentation-xyz.onrender.com/?key=EUER_PASSWORT`

Jeder `git push` auf `main` aktualisiert die Seite automatisch.

## Schritt 6: Am Tag der Vorlesung

- **5 Minuten vorher** die Präsentations-URL öffnen. Der Gratis-Server schläft nach 15 Minuten ohne Zugriffe ein und braucht ca. eine Minute zum Aufwachen.
- Danach bleibt er wach, solange Anfragen kommen. Während des Vortrags ist das kein Problem.
- Nach einer Generalprobe: auf der Fragenfolie **Taste R** drücken, um die Testantworten zu löschen.
- Vollbild: **F** drücken. Übersicht aller Folien: **Esc**.
- Der Link wird auch als Text unter dem QR-Code angezeigt, falls jemand nicht scannen kann.

## Gut zu wissen

- Antworten liegen nur im Arbeitsspeicher. Bei einem Neustart des Servers sind sie weg (für eine Live-Abstimmung reicht das). Wer die Ergebnisse behalten will, macht einen Screenshot oder erweitert den Server um eine Datenbank.
- Ohne `?key=…` sieht man die Folien, kann aber keine Fragen öffnen. So kann niemand aus dem Publikum die Abstimmung steuern.
- Jedes Handy hat eine Antwort pro Frage. Eine neue Antwort ersetzt die alte. Wer den Browser-Speicher löscht, kann erneut abstimmen (für Vorlesungen ausreichend).
- Freitext wird nicht moderiert. Bei einem großen Publikum lieber Auswahlfragen nehmen.
