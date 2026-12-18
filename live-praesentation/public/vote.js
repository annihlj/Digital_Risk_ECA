// Läuft auf dem Handy: zeigt die gerade offene Frage und schickt die Antwort an den Server.
const app = document.getElementById('app');

// Zufällige Geräte-ID, damit jedes Handy nur eine Antwort pro Frage hat
function makeId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
}
let clientId = null;
try {
  clientId = localStorage.getItem('clientId');
  if (!clientId) localStorage.setItem('clientId', (clientId = makeId()));
} catch {
  clientId = makeId();
}

const socket = io();
let current = null;
const given = {}; // questionId -> eigene Antwort

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, attrs);
  node.append(...children);
  return node;
}

function send(value) {
  socket.emit('answer', { clientId, questionId: current.id, value });
  given[current.id] = value;
  render();
}

function render() {
  app.replaceChildren();

  if (!socket.connected) {
    app.append(el('p', { className: 'wait' }, 'Verbindung unterbrochen … verbinde neu'));
    return;
  }
  if (!current) {
    app.append(el('p', { className: 'wait' }, 'Warte auf die nächste Frage …'));
    return;
  }

  app.append(el('h1', {}, current.text));

  if (current.type === 'choice') {
    current.options.forEach((label, i) => {
      const btn = el('button', { className: given[current.id] === i ? 'option selected' : 'option' }, label);
      btn.addEventListener('click', () => send(i));
      app.append(btn);
    });
    if (given[current.id] !== undefined) {
      app.append(el('p', { className: 'hint' }, 'Danke! Du kannst deine Wahl noch ändern.'));
    }
  } else {
    const input = el('input', { type: 'text', maxLength: 140, placeholder: 'Deine Antwort', required: true });
    const form = el('form', {}, input, el('button', { type: 'submit', className: 'option selected' }, 'Senden'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value.trim()) send(input.value.trim());
    });
    app.append(form);
    if (given[current.id] !== undefined) {
      app.append(el('p', { className: 'hint' }, `Gesendet: „${given[current.id]}“. Eine neue Antwort ersetzt die alte.`));
    }
  }
}

socket.on('connect', render);
socket.on('disconnect', render);
socket.on('question', (q) => {
  current = q;
  render();
});
