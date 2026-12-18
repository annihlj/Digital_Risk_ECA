const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const QRCode = require('qrcode');
const questions = require('./questions');

const PORT = process.env.PORT || 3000;
// Passwort für die Steuerung der Präsentation. Auf dem Hoster als Umgebungsvariable setzen!
const PRESENTER_KEY = process.env.PRESENTER_KEY || 'geheim';
// Optional: feste öffentliche Adresse, z. B. https://eure-app.onrender.com
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const MAX_TEXT = 140;

const app = express();
app.set('trust proxy', true); // damit hinter dem Proxy des Hosters "https" erkannt wird
const server = http.createServer(app);
const io = new Server(server);

// ---------- Zustand (liegt nur im Arbeitsspeicher) ----------
let activeId = null; // welche Frage gerade offen ist
const answers = {}; // questionId -> Map(clientId -> Antwort)
for (const q of questions) answers[q.id] = new Map();

const findQuestion = (id) => questions.find((q) => q.id === id);

function results(q) {
  const map = answers[q.id];
  if (q.type === 'choice') {
    const counts = q.options.map(() => 0);
    for (const a of map.values()) counts[a]++;
    return { id: q.id, total: map.size, counts };
  }
  // Freitext: gleiche Antworten zusammenzählen (Groß-/Kleinschreibung egal)
  const freq = new Map();
  for (const a of map.values()) {
    const k = a.toLowerCase();
    freq.set(k, (freq.get(k) || 0) + 1);
  }
  const words = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 40);
  return { id: q.id, total: map.size, words };
}

function publicQuestion() {
  const q = findQuestion(activeId);
  return q ? { id: q.id, type: q.type, text: q.text, options: q.options } : null;
}

function voteUrl(req) {
  return (PUBLIC_URL || `${req.protocol}://${req.get('host')}`) + '/vote';
}

// ---------- HTTP-Routen ----------
app.get('/info', (req, res) => res.json({ voteUrl: voteUrl(req) }));

app.get('/qr.svg', async (req, res) => {
  const svg = await QRCode.toString(voteUrl(req), { type: 'svg', margin: 1 });
  res.type('image/svg+xml').send(svg);
});

app.get('/vote', (req, res) => res.sendFile(path.join(__dirname, 'public', 'vote.html')));
app.use('/reveal', express.static(path.join(__dirname, 'node_modules', 'reveal.js', 'dist')));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Echtzeit (Socket.IO) ----------
io.on('connection', (socket) => {
  let isPresenter = false;

  // Jede neue Verbindung (Handy oder Beamer) bekommt sofort die aktuelle Frage
  socket.emit('question', publicQuestion());

  socket.on('presenter:join', (key, ack) => {
    isPresenter = key === PRESENTER_KEY;
    if (typeof ack === 'function') ack({ ok: isPresenter, questions: isPresenter ? questions : [] });
    if (!isPresenter) return;
    socket.join('presenters');
    for (const q of questions) socket.emit('results', results(q));
  });

  socket.on('presenter:open', (id) => {
    if (!isPresenter) return;
    activeId = findQuestion(id) ? id : null;
    io.emit('question', publicQuestion());
  });

  socket.on('presenter:reset', (id) => {
    const q = findQuestion(id);
    if (!isPresenter || !q) return;
    answers[q.id].clear();
    io.to('presenters').emit('results', results(q));
  });

  socket.on('answer', (msg) => {
    const { clientId, questionId } = msg || {};
    let { value } = msg || {};
    const q = findQuestion(questionId);
    if (!q || questionId !== activeId) return; // nur die offene Frage annehmen
    if (typeof clientId !== 'string' || clientId.length < 8 || clientId.length > 64) return;

    if (q.type === 'choice') {
      if (!Number.isInteger(value) || value < 0 || value >= q.options.length) return;
    } else {
      if (typeof value !== 'string') return;
      value = value.trim().replace(/\s+/g, ' ').slice(0, MAX_TEXT);
      if (!value) return;
    }

    // Pro Gerät eine Antwort je Frage – eine neue überschreibt die alte
    answers[q.id].set(clientId, value);
    io.to('presenters').emit('results', results(q));
  });
});

server.listen(PORT, () => {
  console.log(`Läuft auf http://localhost:${PORT}`);
  console.log(`Präsentation steuern: http://localhost:${PORT}/?key=${PRESENTER_KEY}`);
});
