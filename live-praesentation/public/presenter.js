// Läuft im Browser am Beamer: steuert, welche Frage offen ist, und zeigt die Ergebnisse live.
const key = new URLSearchParams(location.search).get('key');
const questions = {};
let isPresenter = false;
let socket;

function showBanner(text) {
  const b = document.getElementById('banner');
  b.textContent = text;
  b.hidden = !text;
}

function currentQuestionId() {
  const slide = Reveal.getCurrentSlide();
  return (slide && slide.dataset.question) || null;
}

function slideFor(id) {
  return document.querySelector(`section[data-question="${id}"]`);
}

function renderTitle(q) {
  const slide = slideFor(q.id);
  if (slide) slide.querySelector('.q-title').textContent = q.text;
}

function renderResults(r) {
  const q = questions[r.id];
  const slide = slideFor(r.id);
  if (!q || !slide) return;
  const box = slide.querySelector('.results');
  box.replaceChildren();

  if (q.type === 'choice') {
    const max = Math.max(1, ...r.counts);
    q.options.forEach((label, i) => {
      const row = document.createElement('div');
      row.className = 'bar-row';
      const name = document.createElement('span');
      name.className = 'bar-label';
      name.textContent = label;
      const track = document.createElement('div');
      track.className = 'bar-track';
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.width = (r.counts[i] / max) * 100 + '%';
      track.append(bar);
      const count = document.createElement('span');
      count.className = 'bar-count';
      count.textContent = r.counts[i];
      row.append(name, track, count);
      box.append(row);
    });
  } else {
    const cloud = document.createElement('div');
    cloud.className = 'cloud';
    const max = Math.max(1, ...r.words.map((w) => w[1]));
    for (const [word, n] of r.words) {
      const span = document.createElement('span');
      span.textContent = word; // textContent statt innerHTML: kein HTML aus dem Publikum
      span.style.fontSize = 0.7 + (n / max) * 1.3 + 'em';
      cloud.append(span);
    }
    if (!r.words.length) cloud.textContent = 'Noch keine Antworten …';
    box.append(cloud);
  }

  const total = document.createElement('p');
  total.className = 'total';
  total.textContent = `${r.total} ${r.total === 1 ? 'Antwort' : 'Antworten'}`;
  box.append(total);
}

function openCurrent() {
  if (isPresenter) socket.emit('presenter:open', currentQuestionId());
}

Reveal.initialize({ hash: true }).then(() => {
  fetch('/info')
    .then((r) => r.json())
    .then((info) => {
      const shortUrl = info.voteUrl.replace(/^https?:\/\//, '');
      document.querySelectorAll('.vote-url').forEach((el) => (el.textContent = shortUrl));
    });

  socket = io();

  socket.on('connect', () => {
    socket.emit('presenter:join', key, (res) => {
      isPresenter = res.ok;
      if (!isPresenter) {
        showBanner('Nur Ansicht. Zum Steuern ?key=EUER_PASSWORT an die Adresse hängen.');
        return;
      }
      showBanner('');
      for (const q of res.questions) {
        questions[q.id] = q;
        renderTitle(q);
      }
      openCurrent();
    });
  });

  socket.on('disconnect', () => showBanner('Verbindung zum Server unterbrochen … verbinde neu'));
  socket.on('results', renderResults);

  // Folie gewechselt -> passende Frage öffnen (oder alle schließen)
  Reveal.on('slidechanged', openCurrent);

  // Taste R: Antworten der aktuellen Frage zurücksetzen (z. B. nach der Generalprobe)
  Reveal.addKeyBinding({ keyCode: 82, key: 'R', description: 'Antworten zurücksetzen' }, () => {
    const id = currentQuestionId();
    if (isPresenter && id && confirm('Antworten dieser Frage löschen?')) socket.emit('presenter:reset', id);
  });
});
