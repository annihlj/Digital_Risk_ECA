// Hier legt ihr eure Fragen an.
// Die "id" verknüpft eine Frage mit einer Folie: <section data-question="q1"> in public/index.html
//
// type "choice": Auswahlfrage mit Balkendiagramm
// type "text":   Freitext (kurze Antworten), wird als Wortwolke angezeigt

module.exports = [
  {
    id: 'q1',
    type: 'choice',
    text: 'Wie gut kennt ihr euch mit WebSockets aus?',
    options: ['Noch nie gehört', 'Schon mal gehört', 'Schon benutzt', 'Ich könnte das erklären'],
  },
  {
    id: 'q2',
    type: 'text',
    text: 'Was macht für euch eine gute Vorlesung aus? (ein, zwei Wörter)',
  },
];
